import { fileURLToPath } from 'node:url';
import { checkStructure, isDirectory } from './structure-rules.js';

const srcDir = fileURLToPath(new URL('../src', import.meta.url));

if (!isDirectory(srcDir)) {
  console.error(`check-structure: ${srcDir} not found`);
  process.exit(1);
}

const violations = checkStructure(srcDir);
const errors = violations.filter((v) => v.severity === 'error');

for (const violation of violations) {
  const label = violation.severity === 'error' ? 'error' : 'warn ';
  console.error(`${label}  ${violation.file}  [${violation.rule}] ${violation.message}`);
}

if (errors.length > 0) {
  console.error(`\ncheck-structure: ${errors.length} error(s)`);
  process.exit(1);
}

console.log(`check-structure: clean (${violations.length} warning(s))`);
