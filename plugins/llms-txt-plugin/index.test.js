const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const plugin = require('./index');

async function output(t, siteDir) {
  const outDir = await fs.mkdtemp(path.join(os.tmpdir(), 'llms-output-'));
  t.after(() => fs.rm(outDir, { recursive: true, force: true }));
  await plugin({ siteDir, siteConfig: { url: 'https://fluence.dev' } }).postBuild({ outDir });
  return fs.readFile(path.join(outDir, 'docs/build/llms.txt'), 'utf8');
}

test('excludes runner links while retaining ordinary build links', async (t) => {
  const content = await output(t, path.resolve(__dirname, '../..'));
  assert.ok(!content.includes('/docs/build/runners/overview.md'));
  assert.ok(!content.includes('/docs/build/runners/connect_repository.md'));
  assert.ok(content.includes('/docs/build/overview.md'));
});

test('omits empty nested categories while retaining populated categories', async (t) => {
  const siteDir = await fs.mkdtemp(path.join(os.tmpdir(), 'llms-site-'));
  t.after(() => fs.rm(siteDir, { recursive: true, force: true }));
  const sidebar = {
    build: [
      { type: 'category', label: 'Excluded parent', items: [
        { type: 'category', label: 'Excluded child', items: ['build/runners/overview'] },
      ] },
      { type: 'category', label: 'Mixed', items: [
        'build/runners/connect_repository', 'build/runners/synthetic', 'build/overview',
      ] },
      { type: 'category', label: 'Populated', items: ['build/another'] },
    ],
  };
  await fs.writeFile(path.join(siteDir, 'sidebars.js'), `module.exports = ${JSON.stringify(sidebar)};\n`);
  const content = await output(t, siteDir);
  assert.ok(!content.includes('### Excluded parent'));
  assert.ok(!content.includes('### Excluded child'));
  assert.ok(content.includes('### Mixed'));
  assert.ok(!content.includes('/docs/build/runners/synthetic.md'));
  assert.ok(content.includes('/docs/build/overview.md'));
  assert.ok(content.includes('### Populated'));
  assert.ok(content.includes('/docs/build/another.md'));
});
