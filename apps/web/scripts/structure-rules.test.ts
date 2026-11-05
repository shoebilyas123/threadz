import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkStructure } from './structure-rules.js';

const fixtureDir = fileURLToPath(new URL('./__fixtures__/violations', import.meta.url));
const srcDir = fileURLToPath(new URL('../src', import.meta.url));

const EXPECTED_RULES = [
  'placement',
  'test-infra-only',
  'hook-location',
  'runtime-in-types',
  'function-in-constants',
  'namespace-import',
  'molecule-coupling',
  'page-default-export',
  'non-page-default-export',
  'orphan-test',
  'file-size',
];

describe('checkStructure self-test', () => {
  const violations = checkStructure(fixtureDir);
  const found = new Set(violations.map((v) => v.rule));

  it.each(EXPECTED_RULES)('catches a planted %s violation', (rule) => {
    expect(found).toContain(rule);
  });

  it('pins each planted violation to its own file', () => {
    const files = new Set(violations.map((v) => v.file));
    expect(files.size).toBeGreaterThanOrEqual(EXPECTED_RULES.length - 2);
  });
});

describe('checkStructure on the real source tree', () => {
  it('reports no errors', () => {
    const errors = checkStructure(srcDir).filter((v) => v.severity === 'error');
    expect(errors).toEqual([]);
  });
});
