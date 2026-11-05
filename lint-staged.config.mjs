const isLintable = (file) => !file.includes('/__fixtures__/');
const quote = (files) => files.map((file) => JSON.stringify(file)).join(' ');

const run = (command) => (files) => {
  const lintable = files.filter(isLintable);
  return lintable.length > 0 ? [`${command} ${quote(lintable)}`] : [];
};

export default {
  '*.{ts,tsx,js,jsx,mjs,cjs,json,md,yml,yaml}': run('oxfmt --write'),
  '*.{ts,tsx,js,jsx,mjs,cjs}': run('oxlint --fix'),
};
