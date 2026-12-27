import { DurableObject } from 'cloudflare:workers';

import { mergeServices, readServices, writeServices, type NextDnsProfile } from './nextdns.ts';
import { decide } from './policy.ts';
import type { PhoneState } from './state.ts';

/** Near the Focus Device the phone reports every 5 minutes. After this long without a word it counts as away. */
export const IN_RANGE_VALID_MS = 30 * 60_000;
/** Schedules end too when the phone is gone for good, or the block would outlive the app. */
export const PHONE_VALID_MS = 48 * 60 * 60_000;
const RETRY_MS = 60_000;
const MAX_ATTEMPTS = 10;
const ATTEMPTS_WINDOW_MS = 60 * 60_000;

interface Reported extends PhoneState {
  receivedAtMs: number;
}

export type PairResult = { ok: true; token: string; dnsHostname: string } | { ok: false; reason: 'wrong_code' | 'too_many' };
export interface SyncResult {
  /** False when NextDNS could not be updated. The server keeps trying. */
  inSync: boolean;
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

async function sha256(text: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return hex(new Uint8Array(digest));
}

/** One phone and one NextDNS profile. Decides from the last report whether the services are blocked now. */
export class DnsProfile extends DurableObject<Env> {
  // Requests and alarms interleave while NextDNS answers, so its list is changed by one at a time.
  private queue: Promise<unknown> = Promise.resolve();

  private get profile(): NextDnsProfile {
    return { apiKey: this.env.NEXTDNS_API_KEY, profileId: this.env.NEXTDNS_PROFILE_ID };
  }

  /** The newest phone wins: connecting again after a reinstall replaces the old one. */
  async pair(code: string): Promise<PairResult> {
    const nowMs = Date.now();
    const kv = this.ctx.storage.kv;
    const recent = (kv.get<number[]>('attempts') ?? []).filter((at) => at > nowMs - ATTEMPTS_WINDOW_MS);
    if (recent.length >= MAX_ATTEMPTS) return { ok: false, reason: 'too_many' };
    // Counted before checking, so parallel guesses cannot slip past the limit.
    kv.put('attempts', [...recent, nowMs]);
    // Comparing digests tells nothing about how much of the code was right.
    if ((await sha256(code)) !== (await sha256(this.env.SETUP_CODE))) return { ok: false, reason: 'wrong_code' };

    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    kv.put('tokenHash', await sha256(token));
    kv.delete('attempts');
    return { ok: true, token, dnsHostname: `${this.env.NEXTDNS_PROFILE_ID}.dns.nextdns.io` };
  }

  /** Null when the token is not the current phone's. */
  async report(token: string, state: PhoneState): Promise<SyncResult | null> {
    if (!(await this.isPhone(token))) return null;
    this.ctx.storage.kv.put<Reported>('reported', { ...state, receivedAtMs: Date.now() });
    return { inSync: await this.apply() };
  }

  /** Lifts the block, then forgets the phone. Forgets nothing if NextDNS could not be updated. */
  async disconnect(token: string): Promise<SyncResult | null> {
    if (!(await this.isPhone(token))) return null;
    this.ctx.storage.kv.delete('reported');
    const inSync = await this.apply();
    if (inSync) this.ctx.storage.kv.delete('tokenHash');
    return { inSync };
  }

  override async alarm() {
    await this.apply();
  }

  private async isPhone(token: string) {
    const digest = await sha256(token);
    return this.ctx.storage.kv.get<string>('tokenHash') === digest;
  }

  private apply(): Promise<boolean> {
    const run = this.queue.then(() => this.applyNow());
    this.queue = run;
    return run;
  }

  /** Never throws: a failure is retried by alarm. */
  private async applyNow(): Promise<boolean> {
    const { wanted, nextChangeAtMs } = this.decideNow(Date.now());
    try {
      await this.block(wanted);
    } catch (error) {
      console.error('NextDNS was not updated', error);
      await this.ctx.storage.setAlarm(Date.now() + RETRY_MS);
      return false;
    }
    if (nextChangeAtMs === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(nextChangeAtMs);
    return true;
  }

  private decideNow(nowMs: number): { wanted: string[]; nextChangeAtMs: number | null } {
    const reported = this.ctx.storage.kv.get<Reported>('reported');
    const phoneEndsAtMs = (reported?.receivedAtMs ?? 0) + PHONE_VALID_MS;
    if (!reported || nowMs >= phoneEndsAtMs) return { wanted: [], nextChangeAtMs: null };

    const rangeEndsAtMs = reported.receivedAtMs + IN_RANGE_VALID_MS;
    const inRange = reported.inRange && nowMs < rangeEndsAtMs;
    // The phone reports only what covers all chosen apps alike, so one stand-in app answers for every service.
    const app = { packageName: 'any', mode: 'near' } as const;
    const schedules = reported.schedules.map((schedule) => ({ ...schedule, id: '', name: '', enabled: true }));
    const { verdict, nextChangeAtMs } = decide(
      { nowMs, timeZone: reported.timeZone, inRange, passes: [], rules: { apps: [app], schedules } },
      app.packageName,
    );
    return {
      wanted: verdict === 'locked' ? reported.services : [],
      nextChangeAtMs: Math.min(phoneEndsAtMs, inRange ? rangeEndsAtMs : Infinity, nextChangeAtMs ?? Infinity),
    };
  }

  private async block(wanted: string[]) {
    const kv = this.ctx.storage.kv;
    const owned = kv.get<string[]>('owned') ?? [];
    if (wanted.length === 0 && owned.length === 0) return;
    const { next, added, changed } = mergeServices(await readServices(this.profile), owned, wanted);
    if (changed) {
      // Noted first: if the answer gets lost, we still know which entries are ours to remove.
      kv.put('owned', [...new Set([...owned, ...added])]);
      await writeServices(this.profile, next);
    }
    kv.put('owned', added);
  }
}
