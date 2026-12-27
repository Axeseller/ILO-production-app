import { reset, runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test';
import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { IN_RANGE_VALID_MS, PHONE_VALID_MS } from '../../src/dns-profile.ts';

interface Entry {
  id: string;
  active: boolean;
  recreation: boolean;
}

/** Stands in for api.nextdns.io. No test talks to the real one. */
let services: Entry[];
let writes: number;
let answer: (() => Response) | null;

// A Wednesday. In the future, or the alarms set in a test would go off by themselves.
const NOW = Date.parse('2030-01-02T18:00:00Z');
const entry = (id: string, active = true, recreation = false): Entry => ({ id, active, recreation });
const blocked = () => services.filter(({ active }) => active).map(({ id }) => id).sort();
const stub = () => env.DNS_PROFILE.get(env.DNS_PROFILE.idFromName('profile'));

const call = (method: string, path: string, body?: unknown, token?: string) =>
  exports.default.fetch(`https://dns.test${path}`, {
    method,
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });

async function connect() {
  const response = await call('POST', '/v1/connect', { code: 'test-setup-code' });
  expect(response.status).toBe(200);
  return ((await response.json()) as { token: string }).token;
}

const away = { services: ['instagram', 'youtube'], schedules: [], timeZone: 'America/Mexico_City', inRange: false };
const near = { ...away, inRange: true };
const report = async (token: string, state: unknown) => (await call('PUT', '/v1/state', state, token)).json();
const alarmAt = () => runInDurableObject(stub(), (_instance, state) => state.storage.getAlarm());

beforeEach(async () => {
  await reset();
  vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  services = [];
  writes = 0;
  answer = null;
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    expect(String(url)).toBe('https://api.nextdns.io/profiles/abc123/parentalControl/services');
    expect(new Headers(init?.headers).get('X-Api-Key')).toBe('test-key');
    if (answer) return answer();
    if (init?.method !== 'PUT') return Response.json({ data: services });
    writes++;
    services = JSON.parse(init.body as string) as Entry[];
    return new Response(null, { status: 204 });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('connecting', () => {
  it('gives the DNS hostname for the right code only', async () => {
    const good = await call('POST', '/v1/connect', { code: 'test-setup-code' });
    expect(await good.json()).toMatchObject({ dnsHostname: 'abc123.dns.nextdns.io' });
    expect((await call('POST', '/v1/connect', { code: 'nope' })).status).toBe(403);
    expect((await call('POST', '/v1/connect', {})).status).toBe(400);
  });

  it('stops guessing after 10 wrong codes, for an hour', async () => {
    const guesses = await Promise.all(Array.from({ length: 12 }, () => call('POST', '/v1/connect', { code: 'nope' })));
    expect(guesses.filter(({ status }) => status === 403)).toHaveLength(10);
    expect((await call('POST', '/v1/connect', { code: 'test-setup-code' })).status).toBe(429);
    vi.setSystemTime(NOW + 61 * 60_000);
    await connect();
  });

  it('refuses unknown tokens, and the old phone after a new one connects', async () => {
    const old = await connect();
    const current = await connect();
    expect((await call('PUT', '/v1/state', near, old)).status).toBe(401);
    expect((await call('PUT', '/v1/state', near, 'f'.repeat(64))).status).toBe(401);
    expect((await call('PUT', '/v1/state', near)).status).toBe(401);
    expect(services).toEqual([]);
    expect((await call('PUT', '/v1/state', near, current)).status).toBe(200);
  });
});

describe('blocking', () => {
  it('blocks near the Focus Device and lifts it away from it', async () => {
    const token = await connect();
    expect(await report(token, near)).toEqual({ inSync: true });
    expect(blocked()).toEqual(['instagram', 'youtube']);
    await report(token, near);
    expect(writes).toBe(1);
    await report(token, away);
    expect(services).toEqual([]);
  });

  it('follows a schedule by itself', async () => {
    const token = await connect();
    // It is Wednesday 12:00 in Mexico City.
    await report(token, { ...away, schedules: [{ days: [3], startMin: 13 * 60, endMin: 14 * 60 }] });
    expect(blocked()).toEqual([]);
    expect(await alarmAt()).toBe(NOW + 60 * 60_000);
    vi.setSystemTime(NOW + 60 * 60_000);
    await runDurableObjectAlarm(stub());
    expect(blocked()).toEqual(['instagram', 'youtube']);
    vi.setSystemTime(NOW + 120 * 60_000);
    await runDurableObjectAlarm(stub());
    expect(blocked()).toEqual([]);
  });

  it('counts a silent phone as away after 30 minutes', async () => {
    const token = await connect();
    await report(token, near);
    expect(await alarmAt()).toBe(NOW + IN_RANGE_VALID_MS);
    vi.setSystemTime(NOW + IN_RANGE_VALID_MS);
    await runDurableObjectAlarm(stub());
    expect(blocked()).toEqual([]);
  });

  it('drops schedules too when the phone is gone for good', async () => {
    const token = await connect();
    await report(token, { ...away, schedules: [{ days: [1, 2, 3, 4, 5, 6, 7], startMin: 0, endMin: 0 }] });
    expect(blocked()).toEqual(['instagram', 'youtube']);
    vi.setSystemTime(NOW + PHONE_VALID_MS);
    await runDurableObjectAlarm(stub());
    expect(blocked()).toEqual([]);
    expect(await alarmAt()).toBeNull();
  });

  it("keeps the person's own NextDNS entries", async () => {
    services = [entry('tiktok'), entry('youtube', true, true), entry('reddit', false)];
    const before = structuredClone(services);
    const token = await connect();
    await report(token, near);
    expect(services).toEqual([...before, entry('instagram')]);
    await report(token, away);
    expect(services).toEqual(before);
  });
});

describe('when NextDNS fails', () => {
  it.each([
    ['an error status', () => new Response('{}', { status: 500 })],
    ['errors with status 200', () => Response.json({ errors: [{ code: 'x' }] })],
    ['a reply without a list', () => Response.json({})],
    ['a page instead of JSON', () => new Response('<html>')],
  ])('reports %s, never writes, and retries', async (_name, failure) => {
    services = [entry('tiktok')];
    const token = await connect();
    answer = failure;
    expect(await report(token, near)).toEqual({ inSync: false });
    expect(writes).toBe(0);
    expect(await alarmAt()).toBe(NOW + 60_000);
    answer = null;
    await runDurableObjectAlarm(stub());
    expect(blocked()).toEqual(['instagram', 'tiktok', 'youtube']);
  });

  it('stays connected until the block is really lifted', async () => {
    const token = await connect();
    await report(token, near);
    answer = () => new Response('{}', { status: 500 });
    expect((await call('DELETE', '/v1/state', undefined, token)).status).toBe(502);
    answer = null;
    expect((await call('DELETE', '/v1/state', undefined, token)).status).toBe(200);
    expect(services).toEqual([]);
    expect((await call('PUT', '/v1/state', near, token)).status).toBe(401);
  });
});

it.each([
  ['a service outside the list', { ...near, services: ['whatsapp'] }],
  ['an unknown time zone', { ...near, timeZone: 'Mars/Base' }],
  ['a day that does not exist', { ...near, schedules: [{ days: [8], startMin: 0, endMin: 60 }] }],
  ['a missing field', { services: [] }],
  ['no object', 'near'],
])('refuses %s', async (_name, state) => {
  const token = await connect();
  expect((await call('PUT', '/v1/state', state, token)).status).toBe(400);
  expect(writes).toBe(0);
});
