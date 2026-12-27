import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Does not read wrangler.jsonc, so real keys in .dev.vars can never reach a test.
export default defineConfig({
  plugins: [
    cloudflareTest({
      main: './src/index.ts',
      miniflare: {
        compatibilityDate: '2026-12-17',
        durableObjects: { DNS_PROFILE: { className: 'DnsProfile', useSQLite: true } },
        bindings: { NEXTDNS_API_KEY: 'test-key', NEXTDNS_PROFILE_ID: 'abc123', SETUP_CODE: 'test-setup-code' },
      },
    }),
  ],
  test: { include: ['test/worker/*.spec.ts'] },
});
