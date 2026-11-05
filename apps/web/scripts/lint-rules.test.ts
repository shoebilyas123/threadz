import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const fixtureDir = fileURLToPath(new URL('./__fixtures__/lint-violations', import.meta.url));
const config = fileURLToPath(
  new URL('./__fixtures__/lint-violations/.oxlintrc.json', import.meta.url),
);
const oxlint = fileURLToPath(new URL('../../../node_modules/.bin/oxlint', import.meta.url));

function lint(file: string): string {
  const run = spawnSync(oxlint, ['--config', config, file], {
    cwd: fixtureDir,
    encoding: 'utf8',
  });
  return `${run.stdout ?? ''}${run.stderr ?? ''}`;
}

describe('rules-of-hooks through a namespace (UI-Guidelines §5)', () => {
  it('flags a conditional call behind the capitalised Hooks namespace', () => {
    expect(lint('conditional-hook.tsx')).toMatch(/rules-of-hooks/);
  });

  it('cannot see the same call behind a lowercase namespace', () => {
    expect(lint('lowercase-namespace.tsx')).not.toMatch(/rules-of-hooks/);
  });
});
