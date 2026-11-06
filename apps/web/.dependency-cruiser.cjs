/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      comment: 'UI-Guidelines §10 — index files make cycles easy to create by accident.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-own-index-import',
      comment: 'UI-Guidelines §4 — importing your own module index is a cycle.',
      severity: 'error',
      from: { path: '^src/([^/]+)/' },
      to: { path: '^src/$1/index\\.ts$' },
    },
    {
      name: 'no-cross-module-deep-import',
      comment:
        'UI-Guidelines §4 — reach another module only through its index. Pages are exempt ' +
        'because the router lazy-imports them by path; pages-only-from-router keeps that ' +
        'exemption limited to the router.',
      severity: 'error',
      from: { path: '^src/([^/]+)/' },
      to: {
        path: '^src/(?!$1/)[^/]+/',
        pathNot: ['^src/[^/]+/index\\.ts$', '^src/[^/]+/pages/'],
      },
    },
    {
      name: 'globals-index-never-exports-shell',
      comment: 'UI-Guidelines §4 — router → module → globals → router would be a cycle.',
      severity: 'error',
      from: { path: '^src/globals/index\\.ts$' },
      to: { path: '^src/globals/shell/', reachable: true },
    },
    {
      name: 'pages-only-from-router',
      comment: 'UI-Guidelines §4 — no index exports a page; only the router imports one.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/globals/shell/router\\.tsx$' },
      to: { path: '^src/[^/]+/pages/' },
    },
    {
      name: 'no-orphan-modules',
      severity: 'warn',
      from: { orphan: true, pathNot: ['^src/main\\.tsx$', '\\.d\\.ts$', '^src/__tests__/'] },
      to: {},
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    exclude: { path: ['\\.test\\.tsx?$', '^src/__tests__/'] },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: {
      extensions: ['.ts', '.tsx', '.js', '.jsx'],
      mainFields: ['module', 'main', 'types'],
    },
    reporterOptions: { text: { highlightFocused: true } },
  },
};
