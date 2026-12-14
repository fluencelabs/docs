import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.join(process.cwd(), 'out');

function mustExist(rel) {
  const p = path.join(OUT, rel);
  assert.ok(fs.existsSync(p), `Missing expected exported file: ${rel}`);
  return fs.readFileSync(p, 'utf8');
}

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function main() {
  assert.ok(fs.existsSync(OUT), 'Missing out/ directory after next build');

  // Core static outputs required under /docs
  const overviewHtml = mustExist('build/overview.html');
  const overviewMd = mustExist('build/overview.md');
  const apiOverviewHtml = mustExist('build/api/overview.html');
  const mcpHtml = mustExist('build_with_ai/mcp.html');
  const sitemap = mustExist('sitemap.xml');
  const rootLlms = mustExist('llms.txt');
  const buildLlms = mustExist('build/llms.txt');
  const aiLlms = mustExist('build_with_ai/llms.txt');
  const stakeLlms = mustExist('stake/llms.txt');
  const providersLlms = mustExist('connect_servers/llms.txt');
  const fullLlms = mustExist('llms-full.txt');
  const searchIndex = mustExist('api/search');
  mustExist('favicon.ico');

  // Verify static search JSON parses cleanly and contains indexed docs
  const searchJson = JSON.parse(searchIndex);
  assert.ok(
    searchJson &&
      typeof searchJson === 'object' &&
      Array.isArray(searchJson.internalDocumentIDStore?.internalIdToId) &&
      searchJson.internalDocumentIDStore.internalIdToId.length > 0,
    'Static search index must be a non-empty serialized Orama database'
  );

  // Verify Runners are hidden everywhere in public output
  assert.ok(!fs.existsSync(path.join(OUT, 'build/runners')), 'out/build/runners must not be exported');
  for (const [label, text] of [
    ['sitemap.xml', sitemap],
    ['llms.txt', rootLlms],
    ['build/llms.txt', buildLlms],
    ['llms-full.txt', fullLlms],
    ['api/search', searchIndex],
  ]) {
    assert.ok(!/runners/i.test(text), `Runners must not appear in ${label}`);
  }
  assert.ok(!/runners/i.test(overviewMd), 'Runners must not appear in build/overview.md');

  // Verify canonical URL and GA4 G-HVPMK1XBFN (and absence of G-Z28T4R4T7P)
  assert.ok(overviewHtml.includes('https://fluence.ai/docs/build/overview'), 'Canonical URL missing from build/overview.html');
  assert.ok(overviewHtml.includes('G-HVPMK1XBFN'), 'GA4 G-HVPMK1XBFN missing from build/overview.html');
  assert.ok(overviewHtml.includes('href="/docs/_next/static/'), 'basePath /docs missing from _next/static assets');
  assert.ok(apiOverviewHtml.includes('https://fluence.ai/docs/build/api/overview'), 'Canonical URL missing from build/api/overview.html');
  assert.ok(mcpHtml.includes('Claude Code') && mcpHtml.includes('Cursor'), 'Tabs failed to render in build_with_ai/mcp.html');

  // Verify zero double-basePath (/docs/docs/) or old GA tag anywhere in HTML/text outputs
  for (const file of walkFiles(OUT)) {
    if (!/\.(html|xml|txt|md|json)$/.test(file) && path.basename(file) !== 'search') continue;
    const body = fs.readFileSync(file, 'utf8');
    const rel = path.relative(OUT, file);
    assert.ok(!body.includes('/docs/docs/'), `Double /docs/docs/ prefix found in ${rel}`);
    assert.ok(!body.includes('G-Z28T4R4T7P'), `Legacy GA4 ID G-Z28T4R4T7P found in ${rel}`);
    if (rel !== 'llms.txt' && !rel.endsWith('llms.txt')) {
      assert.ok(!body.includes('https://fluence.dev/docs'), `Stale fluence.dev/docs URL found in ${rel}`);
    }
  }

  for (const text of [rootLlms, buildLlms, aiLlms, stakeLlms, providersLlms, sitemap]) {
    assert.ok(!text.includes('https://fluence.dev/'), 'Stale fluence.dev URL found in llms/sitemap');
  }

  // Verify spacious layout CSS variables were generated (guards against missing sidebar/TOC)
  const cssFiles = walkFiles(OUT).filter((f) => f.endsWith('.css'));
  assert.ok(cssFiles.length > 0, 'Expected at least one compiled CSS file in out/');
  const combinedCss = cssFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  assert.ok(
    combinedCss.includes('--fd-sidebar-col:var(--fd-sidebar-width)'),
    'Missing spacious layout --fd-sidebar-col rule in compiled CSS (sidebar would render at 0px)'
  );
  assert.ok(
    combinedCss.includes('--fd-toc-width:calc(var(--spacing)'),
    'Missing spacious layout --fd-toc-width rule in compiled CSS (TOC would render at 0px)'
  );

  console.log('[verify-export] All static export checks passed.');
}

main();
