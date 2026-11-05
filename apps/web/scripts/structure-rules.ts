import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parseSync } from 'oxc-parser';

export interface Violation {
  rule: string;
  file: string;
  message: string;
  severity: 'error' | 'warn';
}

interface FileFacts {
  imports: string[];
  namespaceImportSources: string[];
  runtimeExportNames: string[];
  functionExportNames: string[];
  hasDefaultExport: boolean;
  lines: number;
}

const KIND_FOLDERS = [
  'api',
  'assets',
  'components',
  'constants',
  'data',
  'hooks',
  'lib',
  'pages',
  'styles',
  'types',
];
const KIND_FOLDER_SET = new Set(KIND_FOLDERS);
const COMPONENT_SUBFOLDERS = new Set(['molecules', 'organisms']);
const SRC_ROOT_FILES = new Set(['main.tsx', 'vite-env.d.ts']);
const WARN_LINES = 400;
const FAIL_LINES = 600;

/**
 * Lists every source file under a directory.
 * @param dir Directory to walk.
 * @returns Absolute paths of .ts and .tsx files.
 */
export function listSourceFiles(dir: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) found.push(...listSourceFiles(full));
    else if (/\.tsx?$/.test(entry.name)) found.push(full);
  }
  return found.toSorted();
}

function walk(node: unknown, visit: (node: Record<string, unknown>) => void): void {
  if (Array.isArray(node)) {
    for (const child of node) walk(child, visit);
    return;
  }
  if (node === null || typeof node !== 'object') return;
  const record = node as Record<string, unknown>;
  if (typeof record['type'] === 'string') visit(record);
  for (const key of Object.keys(record)) {
    if (key === 'parent') continue;
    walk(record[key], visit);
  }
}

function isFunctionLike(node: Record<string, unknown> | undefined): boolean {
  const type = node?.['type'];
  return type === 'ArrowFunctionExpression' || type === 'FunctionExpression';
}

function collectFacts(file: string, source: string): FileFacts {
  const facts: FileFacts = {
    imports: [],
    namespaceImportSources: [],
    runtimeExportNames: [],
    functionExportNames: [],
    hasDefaultExport: false,
    lines: source.split('\n').length,
  };

  const { program } = parseSync(file, source, { sourceType: 'module' });

  for (const node of program.body as unknown as Record<string, unknown>[]) {
    const type = node['type'];

    if (type === 'ImportDeclaration') {
      const moduleSource = (node['source'] as { value: string }).value;
      facts.imports.push(moduleSource);
      const specifiers = (node['specifiers'] ?? []) as Record<string, unknown>[];
      if (
        node['importKind'] !== 'type' &&
        specifiers.some((s) => s['type'] === 'ImportNamespaceSpecifier')
      ) {
        facts.namespaceImportSources.push(moduleSource);
      }
      continue;
    }

    if (type === 'ExportAllDeclaration' || type === 'ExportNamedDeclaration') {
      const from = node['source'] as { value: string } | null;
      if (from) facts.imports.push(from.value);
    }

    if (type === 'ExportDefaultDeclaration') {
      facts.hasDefaultExport = true;
      continue;
    }

    if (type !== 'ExportNamedDeclaration' || node['exportKind'] === 'type') continue;

    const declaration = node['declaration'] as Record<string, unknown> | null;
    if (!declaration) continue;

    const declarationType = declaration['type'];
    if (
      declarationType === 'TSTypeAliasDeclaration' ||
      declarationType === 'TSInterfaceDeclaration'
    )
      continue;

    if (declarationType === 'FunctionDeclaration' || declarationType === 'ClassDeclaration') {
      const name = (declaration['id'] as { name: string } | null)?.name ?? '';
      facts.runtimeExportNames.push(name);
      if (declarationType === 'FunctionDeclaration') facts.functionExportNames.push(name);
      continue;
    }

    if (declarationType === 'VariableDeclaration') {
      for (const declarator of declaration['declarations'] as Record<string, unknown>[]) {
        const id = declarator['id'] as Record<string, unknown>;
        const name = (id['name'] as string | undefined) ?? '';
        facts.runtimeExportNames.push(name);
        if (isFunctionLike(declarator['init'] as Record<string, unknown> | undefined)) {
          facts.functionExportNames.push(name);
        }
      }
      continue;
    }

    if (declarationType === 'TSEnumDeclaration') {
      facts.runtimeExportNames.push((declaration['id'] as { name: string }).name);
    }
  }

  walk(program, (node) => {
    if (node['type'] === 'ImportExpression') {
      const argument = node['source'] as { type?: string; value?: unknown } | undefined;
      if (argument?.type === 'Literal' && typeof argument.value === 'string') {
        facts.imports.push(argument.value);
      }
    }
  });

  return facts;
}

function describeLocation(segments: string[]): {
  module: string;
  kind: string | undefined;
  componentKind: string | undefined;
  isModuleIndex: boolean;
} {
  const [module = '', second, third] = segments;
  return {
    module,
    kind: segments.length > 2 ? second : undefined,
    componentKind: second === 'components' ? third : undefined,
    isModuleIndex: segments.length === 2 && second === 'index.ts',
  };
}

function checkPlacement(relPath: string, segments: string[], push: (v: Violation) => void): void {
  if (segments.length === 1) {
    if (!SRC_ROOT_FILES.has(segments[0] ?? '')) {
      push({
        rule: 'placement',
        file: relPath,
        severity: 'error',
        message: `only ${[...SRC_ROOT_FILES].join(', ')} may sit directly in src/`,
      });
    }
    return;
  }

  const { module, kind, componentKind, isModuleIndex } = describeLocation(segments);

  if (module === '__tests__') {
    if (/\.test\.tsx?$/.test(relPath)) {
      push({
        rule: 'test-infra-only',
        file: relPath,
        severity: 'error',
        message: '__tests__/ holds shared test infrastructure only, never test files',
      });
    }
    return;
  }

  if (isModuleIndex) return;

  if (module === 'globals' && kind === 'shell') return;

  if (!kind || !KIND_FOLDER_SET.has(kind)) {
    push({
      rule: 'placement',
      file: relPath,
      severity: 'error',
      message: `"${kind ?? segments[1]}" is not a resource folder (${KIND_FOLDERS.join(', ')})`,
    });
    return;
  }

  if (
    kind === 'components' &&
    segments.length > 3 &&
    !COMPONENT_SUBFOLDERS.has(componentKind ?? '')
  ) {
    push({
      rule: 'placement',
      file: relPath,
      severity: 'error',
      message: 'components/ holds only molecules/ and organisms/',
    });
  }
}

function checkExports(
  relPath: string,
  kind: string | undefined,
  facts: FileFacts,
  push: (v: Violation) => void,
): void {
  if (kind === 'types') {
    for (const name of facts.runtimeExportNames) {
      push({
        rule: 'runtime-in-types',
        file: relPath,
        severity: 'error',
        message: `types/ must not export a runtime value ("${name}")`,
      });
    }
  }

  if (kind === 'constants') {
    for (const name of facts.functionExportNames) {
      push({
        rule: 'function-in-constants',
        file: relPath,
        severity: 'error',
        message: `constants/ must not export a function ("${name}")`,
      });
    }
  }

  const isPage = kind === 'pages';
  if (isPage && !facts.hasDefaultExport) {
    push({
      rule: 'page-default-export',
      file: relPath,
      severity: 'error',
      message: 'a route page needs a default export for lazy loading',
    });
  }
  if (!isPage && facts.hasDefaultExport) {
    push({
      rule: 'non-page-default-export',
      file: relPath,
      severity: 'error',
      message: 'named exports everywhere; only route pages keep a default export',
    });
  }
}

function checkHooks(
  relPath: string,
  kind: string | undefined,
  facts: FileFacts,
  push: (v: Violation) => void,
): void {
  if (kind === 'hooks') return;
  for (const name of facts.runtimeExportNames) {
    if (/^use[A-Z]/.test(name)) {
      push({
        rule: 'hook-location',
        file: relPath,
        severity: 'error',
        message: `"${name}" is a hook and must live in a hooks/ folder`,
      });
    }
  }
}

function checkImports(
  relPath: string,
  componentKind: string | undefined,
  facts: FileFacts,
  push: (v: Violation) => void,
): void {
  for (const source of facts.namespaceImportSources) {
    if (source.startsWith('@/')) {
      push({
        rule: 'namespace-import',
        file: relPath,
        severity: 'error',
        message: `"import * as" from "${source}" is banned; import namespaces by name`,
      });
    }
  }

  if (componentKind !== 'molecules') return;
  for (const source of facts.imports) {
    if (/(^|\/)(hooks|api)(\/|$)/.test(source)) {
      push({
        rule: 'molecule-coupling',
        file: relPath,
        severity: 'error',
        message: `a molecule is presentational and must not import "${source}"`,
      });
    }
  }
}

function checkSize(relPath: string, facts: FileFacts, push: (v: Violation) => void): void {
  if (facts.lines > FAIL_LINES) {
    push({
      rule: 'file-size',
      file: relPath,
      severity: 'error',
      message: `${facts.lines} lines exceeds the ${FAIL_LINES} line limit`,
    });
  } else if (facts.lines > WARN_LINES) {
    push({
      rule: 'file-size',
      file: relPath,
      severity: 'warn',
      message: `${facts.lines} lines is over the ${WARN_LINES} line guideline`,
    });
  }
}

/**
 * Checks a source tree against the UI structure guidelines.
 * @param srcDir Directory holding the module tree.
 * @returns Every violation found, errors and warnings together.
 */
export function checkStructure(srcDir: string): Violation[] {
  const violations: Violation[] = [];
  const push = (v: Violation): void => void violations.push(v);
  const files = listSourceFiles(srcDir);
  const fileSet = new Set(files);

  for (const file of files) {
    const relPath = relative(srcDir, file);
    const segments = relPath.split(sep);
    checkPlacement(relPath, segments, push);

    if (/\.test\.tsx?$/.test(file)) {
      const subject = file.replace(/\.test\.(tsx?)$/, '.$1');
      const alternate = subject.endsWith('.ts') ? `${subject}x` : subject.replace(/x$/, '');
      if (!fileSet.has(subject) && !fileSet.has(alternate)) {
        push({
          rule: 'orphan-test',
          file: relPath,
          severity: 'error',
          message: 'a colocated test must sit beside the file it exercises',
        });
      }
      continue;
    }

    const { kind, componentKind } = describeLocation(segments);
    const facts = collectFacts(file, readFileSync(file, 'utf8'));
    checkExports(relPath, kind, facts, push);
    checkHooks(relPath, kind, facts, push);
    checkImports(relPath, componentKind, facts, push);
    checkSize(relPath, facts, push);
  }

  return violations;
}

/**
 * Checks whether a path points at an existing directory.
 * @param path Path to test.
 * @returns True when the path is a directory.
 */
export function isDirectory(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}
