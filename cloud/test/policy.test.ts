import assert from 'node:assert/strict';
import { test } from 'node:test';

import policyCases from '../../shared/policy-cases.json' with { type: 'json' };
import { decide, survivingPasses } from '../src/policy.ts';
import type { AppRule, EngineInput, Schedule } from '../src/types.ts';

interface PolicyCase {
  name: string;
  now: string;
  timeZone: string;
  inRange: boolean;
  apps: AppRule[];
  schedules: Schedule[];
  passes: { packageName: string; startedAt: string; endsAt: string }[];
  packageName: string;
  expect: {
    verdict: string;
    reason: string;
    nextChangeAt: string | null;
    passEndsAt: string | null;
    survivingPasses: string[];
  };
}

const cases = policyCases.cases as PolicyCase[];
const epoch = (iso: string | null) => (iso === null ? null : Date.parse(iso));

for (const c of cases) {
  test(c.name, () => {
    const input: EngineInput = {
      nowMs: Date.parse(c.now),
      timeZone: c.timeZone,
      inRange: c.inRange,
      passes: c.passes.map((pass) => ({
        packageName: pass.packageName,
        startedAtMs: Date.parse(pass.startedAt),
        endsAtMs: Date.parse(pass.endsAt),
      })),
      rules: { apps: c.apps, schedules: c.schedules },
    };
    assert.deepEqual(decide(input, c.packageName), {
      verdict: c.expect.verdict,
      reason: c.expect.reason,
      nextChangeAtMs: epoch(c.expect.nextChangeAt),
      passEndsAtMs: epoch(c.expect.passEndsAt),
    });
    assert.deepEqual(
      survivingPasses(input).map((pass) => pass.packageName),
      c.expect.survivingPasses,
    );
  });
}
