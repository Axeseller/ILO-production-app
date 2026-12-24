# DNS server

Blocks the websites of chosen apps through NextDNS while the phone is near the Focus Device or a
schedule is on. A Cloudflare Worker with one Durable Object. V1 serves one phone and one NextDNS profile.

The phone's block screen does not depend on it. If this server is down, only websites are affected.

It is an optional extra for browsers the app cannot read itself, and off until someone enters the code. The
app covers websites in Vanadium and Firefox directly (`BrowserWatch.kt`), at once. DNS is slow: answers are
remembered for up to 5 minutes. Measured on 2026-12-23: 1 min 4 s and 3 min 58 s to block, about 3 min 30 s to unblock.

## Set up

Use a NextDNS profile made for this. Services you block there yourself are left alone, but DNS
settings in it apply to the whole phone.

From this folder, with `npm install` done:

1. `npx wrangler login`
2. `npm run deploy`. If it asks for the secrets first, do step 3 and repeat.
3. Set each secret. Wrangler asks for the value; never put one in git or in a chat.
   - `npx wrangler secret put NEXTDNS_API_KEY`: at the bottom of https://my.nextdns.io/account
   - `npx wrangler secret put NEXTDNS_PROFILE_ID`: the 6 characters in the profile's address
   - `npx wrangler secret put SETUP_CODE`: a random code, typed once in the app. Make one with
     `openssl rand -hex 8`. Whoever has it can control the profile.
4. Put the `https://….workers.dev` address into `extra.dnsServer` in `../app.json` and build the app.
5. In the app: Settings, Websites. Enter the code, then follow the Private DNS step.

A VPN on the phone, such as Tailscale, can break Private DNS for every app inside it. Exclude ProjectNow
and the browsers in the VPN app. If ProjectNow is inside, it cannot report, and websites stay as they
were until the times below run out.

## API

| Request | Body | Answer |
| --- | --- | --- |
| `POST /v1/connect` | `{ code }` | `{ token, dnsHostname }`; 403 wrong code; 429 after 10 tries in an hour |
| `PUT /v1/state` | `{ services, schedules: [{ days, startMin, endMin }], timeZone, inRange }` | `{ inSync }` |
| `DELETE /v1/state` | none | `{ inSync }`; 502 if the block could not be lifted, and the phone stays connected |

The last two need `Authorization: Bearer <token>`. Connecting again replaces the earlier phone.

- `services` are ids from `../shared/dns/services.json`. Anything else is refused. WhatsApp must stay out of it.
- Only locks reach DNS. An "Always" app away from the Focus Device keeps its website open, so that a
  15 minute pass never waits for DNS.
- Near ends 30 minutes after the last report, everything else after 48 hours.
- If NextDNS fails, the server tries again every minute.

## Check

`npm run typecheck` and `npm test`. Tests use a stand-in for NextDNS and never read real keys.
