/** Client for the one part of NextDNS this uses: https://docs.nextdns.io/api-reference/profiles/settings */

interface ServiceEntry {
  id: string;
  active: boolean;
  recreation: boolean;
}

export interface NextDnsProfile {
  apiKey: string;
  profileId: string;
}

const TIMEOUT_MS = 10_000;

async function request({ apiKey, profileId }: NextDnsProfile, init?: { method: string; body: string }) {
  const response = await fetch(`https://api.nextdns.io/profiles/${profileId}/parentalControl/services`, {
    ...init,
    headers: { 'X-Api-Key': apiKey, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await response.text();
  const body = (text ? JSON.parse(text) : {}) as { data?: ServiceEntry[]; errors?: { code: string }[] };
  // NextDNS can decline a change with status 200.
  if (!response.ok || body.errors) {
    throw new Error(`NextDNS ${response.status} ${body.errors?.map(({ code }) => code).join() ?? ''}`);
  }
  return body.data;
}

export async function readServices(profile: NextDnsProfile) {
  const data = await request(profile);
  // Writing replaces the whole list, so never go on from a reply that was not understood.
  if (!Array.isArray(data)) throw new Error('NextDNS sent no service list');
  return data;
}

export const writeServices = (profile: NextDnsProfile, services: ServiceEntry[]) =>
  request(profile, { method: 'PUT', body: JSON.stringify(services) });

/**
 * The list with `wanted` blocked. Entries the person made in NextDNS stay as they are; only the ones
 * in `owned`, added by us earlier, are taken away again.
 */
export function mergeServices(current: ServiceEntry[], owned: string[], wanted: string[]) {
  const theirs = current.filter(({ id, active }) => !owned.includes(id) && (active || !wanted.includes(id)));
  const added = wanted.filter((id) => !theirs.some((entry) => entry.id === id));
  const next = [
    ...theirs.map(({ id, active, recreation }) => ({ id, active, recreation })),
    ...added.map((id) => ({ id, active: true, recreation: false })),
  ];
  const key = (entries: ServiceEntry[]) => entries.map((e) => `${e.id} ${e.active} ${e.recreation}`).sort().join();
  return { next, added, changed: key(next) !== key(current) };
}
