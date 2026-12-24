import { parsePhoneState } from './state.ts';

export { DnsProfile } from './dns-profile.ts';

const MAX_BODY_BYTES = 16 * 1024;

const reply = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const unauthorized = () => reply(401, { error: 'not_connected' });

async function readJson(request: Request): Promise<unknown> {
  if (Number(request.headers.get('Content-Length') ?? Infinity) > MAX_BODY_BYTES) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}

const bearer = (request: Request) => /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('Authorization') ?? '')?.[1];

export default {
  async fetch(request, env): Promise<Response> {
    // V1 serves one phone and one NextDNS profile.
    const profile = env.DNS_PROFILE.get(env.DNS_PROFILE.idFromName('profile'));
    const route = `${request.method} ${new URL(request.url).pathname}`;

    if (route === 'POST /v1/connect') {
      const body = (await readJson(request)) as { code?: unknown } | null;
      if (typeof body?.code !== 'string') return reply(400, { error: 'bad_request' });
      const result = await profile.pair(body.code);
      if (!result.ok) return reply(result.reason === 'too_many' ? 429 : 403, { error: result.reason });
      return reply(200, { token: result.token, dnsHostname: result.dnsHostname });
    }

    if (route === 'PUT /v1/state' || route === 'DELETE /v1/state') {
      const token = bearer(request);
      if (!token) return unauthorized();
      if (request.method === 'DELETE') {
        const result = await profile.disconnect(token);
        return result ? reply(result.inSync ? 200 : 502, result) : unauthorized();
      }
      const state = parsePhoneState(await readJson(request));
      if (!state) return reply(400, { error: 'bad_request' });
      const result = await profile.report(token, state);
      return result ? reply(200, result) : unauthorized();
    }

    return reply(404, { error: 'not_found' });
  },
} satisfies ExportedHandler<Env>;
