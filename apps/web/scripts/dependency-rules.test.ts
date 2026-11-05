import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const webDir = fileURLToPath(new URL('..', import.meta.url));
const fixtureDir = fileURLToPath(new URL('./__fixtures__/dep-violations', import.meta.url));
const depcruise = fileURLToPath(new URL('../node_modules/.bin/depcruise', import.meta.url));
const config = fileURLToPath(new URL('../.dependency-cruiser.cjs', import.meta.url));

const EXPECTED_RULES = [
  'no-circular',
  'no-own-index-import',
  'no-cross-module-deep-import',
  'globals-index-never-exports-shell',
  'pages-only-from-router',
];

function cruise(cwd: string): { exitCode: number; ruleNames: Set<string>; errorNames: string[] } {
  const run = spawnSync(depcruise, ['src', '--config', config, '--output-type', 'json'], {
    cwd,
    encoding: 'utf8',
  });
  const parsed = JSON.parse(run.stdout ?? '') as {
    summary: { violations: { rule: { name: string; severity: string } }[] };
  };
  const violations = parsed.summary.violations;
  return {
    exitCode: run.status ?? 1,
    ruleNames: new Set(violations.map((v) => v.rule.name)),
    errorNames: violations.filter((v) => v.rule.severity === 'error').map((v) => v.rule.name),
  };
}

describe('dependency-cruiser self-test', () => {
  const result = cruise(fixtureDir);

  it.each(EXPECTED_RULES)('catches a planted %s violation', (rule) => {
    expect(result.ruleNames).toContain(rule);
  });
});

describe('dependency-cruiser on the real source tree', () => {
  it('reports no errors', () => {
    const result = cruise(webDir);
    expect(result.errorNames).toEqual([]);
    expect(result.exitCode).toBe(0);
  });
});
