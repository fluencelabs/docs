import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const ROOT = process.cwd();
const DOCS_SRC = path.join(ROOT, 'docs');
const CONTENT_OUT = path.join(ROOT, 'content', 'docs');
const PUBLIC_OUT = path.join(ROOT, 'public');

const SITE_ORIGIN = 'https://fluence.ai';
const DOCS_BASE = '/docs';
const BASE_URL = `${SITE_ORIGIN}${DOCS_BASE}`;

const SPECIAL_FILES = new Set(['llms_txt_override.md', 'llms_txt_include_head.md']);
const EXCLUDED_PREFIXES = ['build/runners/'];

const SECTION_META = {
  build: {
    title: 'Build',
    description: 'GPU, CPU, Cloud Agents & API v3',
    icon: 'Cpu',
    root: true,
    categoryLabels: {
      'CPU Cloud': '---Compute & Agents---',
      API: '---Developers---',
    },
  },
  build_with_ai: {
    title: 'Build with AI',
    description: 'MCP server & agent workflows',
    icon: 'Bot',
    root: true,
  },
  stake: {
    title: 'Stake',
    description: 'FLT staking & chain claims',
    icon: 'Coins',
    root: true,
  },
  connect_servers: {
    title: 'Connect Servers',
    description: 'Bare-metal provider guides',
    icon: 'Server',
    root: true,
  },
};

function isExcluded(relPath) {
  const normalized = relPath.replaceAll('\\', '/');
  if (SPECIAL_FILES.has(path.posix.basename(normalized))) return true;
  return EXCLUDED_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function cleanGeneratedOutputs() {
  fs.rmSync(CONTENT_OUT, { recursive: true, force: true });
  for (const name of [
    'build',
    'build_with_ai',
    'stake',
    'connect_servers',
    'llms.txt',
    'llms-full.txt',
    'sitemap.xml',
  ]) {
    fs.rmSync(path.join(PUBLIC_OUT, name), { recursive: true, force: true });
  }
  fs.mkdirSync(CONTENT_OUT, { recursive: true });
  fs.mkdirSync(PUBLIC_OUT, { recursive: true });
}

function walkDocs(dir, baseDir = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkDocs(full, baseDir));
    } else if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.mdx'))) {
      const rel = path.relative(baseDir, full).replaceAll('\\', '/');
      if (!isExcluded(rel)) out.push(rel);
    }
  }
  return out.sort();
}

function copyAssets(dir, baseDir = dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (!entry.isDirectory()) continue;
    const relDir = path.relative(baseDir, full).replaceAll('\\', '/');
    if (EXCLUDED_PREFIXES.some((prefix) => `${relDir}/`.startsWith(prefix))) continue;
    if (entry.name === 'assets') {
      const dest = path.join(PUBLIC_OUT, relDir);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.cpSync(full, dest, { recursive: true });
    } else {
      copyAssets(full, baseDir);
    }
  }
}

function parseFrontMatter(raw) {
  const text = raw.replace(/\r\n/g, '\n');
  const fm = {};
  let body = text;
  if (text.startsWith('---\n')) {
    const end = text.indexOf('\n---\n', 4);
    if (end !== -1) {
      const block = text.slice(4, end);
      body = text.slice(end + 5);
      for (const line of block.split('\n')) {
        const idx = line.indexOf(':');
        if (idx !== -1) {
          const k = line.slice(0, idx).trim();
          const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
          fm[k] = v;
        }
      }
    }
  }
  return { fm, body };
}

function extractTitleAndDescription(filePath) {
  let content;
  try {
    content = fs.readFileSync(filePath, 'utf8');
  } catch {
    return { title: null, description: null };
  }
  const { fm, body } = parseFrontMatter(content);
  let title = fm.title || null;
  const description = fm.description || null;
  if (!title) {
    const h1 = body.match(/^#\s+(.+)$/m);
    if (h1) title = h1[1].trim();
  }
  return { title, description };
}

function parseAdmonitionHeader(line) {
  const m = line.trim().match(/^:::(tip|info|note|warning|caution|danger)(?:\s+(.*))?$/);
  if (!m) return null;
  const kind = m[1];
  let title = (m[2] || '').trim();
  if (title.startsWith('[') && title.endsWith(']')) {
    title = title.slice(1, -1).trim();
  }
  let mapped = 'info';
  if (kind === 'warning' || kind === 'caution') mapped = 'warn';
  else if (kind === 'danger') mapped = 'error';
  return { mapped, title };
}

function escapeXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function resolveDocRoute(relLink, fileDir) {
  const hashIdx = relLink.indexOf('#');
  const pathPart = hashIdx === -1 ? relLink : relLink.slice(0, hashIdx);
  const anchor = hashIdx === -1 ? '' : relLink.slice(hashIdx);
  const joined = path.posix.normalize(path.posix.join('/', fileDir, pathPart));
  const noExt = joined.replace(/\.mdx?$/, '');
  return `${noExt}${anchor}`;
}

const ALLOWED_MDX_TAGS = new Set([
  'Callout',
  '/Callout',
  'Cards',
  '/Cards',
  'Card',
  '/Card',
  'Tabs',
  '/Tabs',
  'Tab',
  '/Tab',
  'br',
  'hr',
  'sup',
  '/sup',
  'sub',
  '/sub',
  'kbd',
  '/kbd',
]);

function sanitizeMdxSegment(seg, fileDir) {
  // Rewrite fluence.dev / fluence.ai docs links to internal basePath-relative routes (no /docs prefix; next/link adds basePath)
  seg = seg.replace(
    /https:\/\/fluence\.(?:dev|ai)\/docs\/([a-zA-Z0-9_/\-]+?)(?:\.mdx?)?(#[^)\s]*)?(?=[\s)\]])/g,
    (_, target, anchor = '') => `/${target}${anchor}`
  );

  // Rewrite relative asset image paths to public-root /<dir>/assets/... (fumadocs remark-image resolves against public/ and Next basePath prefixes /docs)
  seg = seg.replace(
    /!\[([^\]]*)\]\((?:\.\/)?assets\/([^)]+)\)/g,
    (_, alt, assetPath) => `![${alt}](/${fileDir}assets/${assetPath})`
  );

  // Rewrite relative .md/.mdx doc links so createRelativeLink/next-link resolve cleanly
  seg = seg.replace(
    /\]\(([^)#\s]+\.mdx?(?:#[^)\s]*)?)\)/g,
    (full, target) => {
      if (/^[a-z]+:/i.test(target) || target.startsWith('/')) return full;
      return `](${resolveDocRoute(target, fileDir)})`;
    }
  );

  // Escape curly braces for MDX
  seg = seg.replace(/\{/g, '\\{').replace(/\}/g, '\\}');

  // Escape non-MDX angle brackets and drop HTML comments
  seg = seg.replace(/<!--[\s\S]*?-->|<([a-zA-Z_/][^>\n]*)>/g, (inner, tag) => {
    const tagName = tag ? tag.split(/[\s/>]/)[0] : '';
    if (ALLOWED_MDX_TAGS.has(tagName)) return inner;
    if (inner.startsWith('<!--') && inner.endsWith('-->')) return '';
    if (inner.startsWith('<http://') || inner.startsWith('<https://')) {
      const url = inner.slice(1, -1);
      return `[${url}](${url})`;
    }
    return `&lt;${inner.slice(1, -1)}&gt;`;
  });

  seg = seg.replace(/<(?![a-zA-Z/])/g, '&lt;');
  return seg;
}

function sanitizeMdxLine(line, fileDir) {
  const parts = line.split(/(`+[^`]*`+)/g);
  for (let i = 0; i < parts.length; i += 2) {
    parts[i] = sanitizeMdxSegment(parts[i], fileDir);
  }
  return parts.join('');
}

function convertDocusaurusTabsToMdx(text) {
  const tabsPattern = /<Tabs([^>]*)>([\s\S]*?)<\/Tabs>/g;
  return text.replace(tabsPattern, (_, tabsAttrs, inner) => {
    const labels = [];
    const tabs = [];
    const itemPattern = /<TabItem\s+([^>]*)>([\s\S]*?)<\/TabItem>/g;
    let match;
    while ((match = itemPattern.exec(inner)) !== null) {
      const attrs = match[1];
      const itemBody = match[2]
        .split('\n')
        .map((line) => line.replace(/^\s{4}/, ''))
        .join('\n')
        .trim();
      const labelMatch = attrs.match(/label=["']([^"']*)["']/);
      const valueMatch = attrs.match(/value=["']([^"']*)["']/);
      const label = labelMatch ? labelMatch[1] : valueMatch ? valueMatch[1] : `Tab ${tabs.length + 1}`;
      labels.push(label);
      tabs.push({ label, body: itemBody });
    }
    if (tabs.length === 0) return inner;
    const groupMatch = tabsAttrs.match(/groupId=["']([^"']*)["']/);
    const groupAttr = groupMatch ? ` groupId=${JSON.stringify(groupMatch[1])} persist` : '';
    const itemsAttr = `items={${JSON.stringify(labels)}}`;
    const renderedTabs = tabs
      .map((t) => `<Tab value=${JSON.stringify(t.label)}>\n\n${t.body}\n\n</Tab>`)
      .join('\n');
    return `<Tabs ${itemsAttr}${groupAttr}>\n${renderedTabs}\n</Tabs>`;
  });
}

function convertToMdx(raw, relPath, fallbackTitle) {
  const fileDir = path.posix.dirname(relPath) === '.' ? '' : `${path.posix.dirname(relPath)}/`;
  const { fm, body: rawBody } = parseFrontMatter(raw);

  // Set aside code fences during <Tabs> conversion
  const codeBlocks = [];
  let body = rawBody.replace(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, (block) => {
    codeBlocks.push(block);
    return `\u0000FENCE_${codeBlocks.length - 1}\u0000`;
  });
  // Strip Docusaurus theme imports before Tabs conversion (Tabs/Tab come from getMDXComponents)
  body = body.replace(/^import\s+.*?from\s+['"]@theme\/.*?['"];?\s*$/gm, '');
  body = convertDocusaurusTabsToMdx(body);
  body = body.replace(/\u0000FENCE_(\d+)\u0000/g, (_, i) => codeBlocks[Number(i)]);

  const lines = body.split('\n');
  let title = fm.title || '';
  const description = fm.description || '';
  const outLines = [];
  let inFence = false;
  let fenceMarker = '';
  let calloutStack = 0;
  let seenH1 = false;

  for (const line of lines) {
    const trimmed = line.trimStart();
    if (!inFence && (trimmed.startsWith('```') || trimmed.startsWith('~~~'))) {
      inFence = true;
      fenceMarker = trimmed.slice(0, 3);
      outLines.push(line);
      continue;
    }
    if (inFence) {
      if (trimmed.startsWith(fenceMarker)) {
        inFence = false;
        fenceMarker = '';
      }
      outLines.push(line);
      continue;
    }

    if (!seenH1 && trimmed.startsWith('# ')) {
      seenH1 = true;
      if (!title) title = trimmed.slice(2).trim();
      continue;
    }

    const adm = parseAdmonitionHeader(line);
    if (adm) {
      calloutStack += 1;
      const titleAttr = adm.title ? ` title="${adm.title.replace(/"/g, '\\"')}"` : '';
      outLines.push(`<Callout type="${adm.mapped}"${titleAttr}>`);
      continue;
    }

    if (calloutStack > 0 && trimmed === ':::') {
      calloutStack -= 1;
      outLines.push('</Callout>');
      continue;
    }

    const safeTagLine = trimmed.match(/^<(\/?(?:Tabs|Tab))\b/);
    if (safeTagLine) {
      outLines.push(line);
      continue;
    }

    outLines.push(sanitizeMdxLine(line, fileDir));
  }

  while (calloutStack > 0) {
    calloutStack -= 1;
    outLines.push('</Callout>');
  }

  if (!title) title = fallbackTitle;
  const content = outLines.join('\n').replace(/^\n+/, '');
  const fmLines = [`title: ${JSON.stringify(title)}`];
  if (description) fmLines.push(`description: ${JSON.stringify(description)}`);
  return `---\n${fmLines.join('\n')}\n---\n\n${content.trimEnd()}\n`;
}

function cleanMarkdownForDisplay(raw, relPath) {
  const fileDir = path.posix.dirname(relPath) === '.' ? '' : `${path.posix.dirname(relPath)}/`;
  let content = raw.replace(/\r\n/g, '\n');

  // 1. Strip YAML front matter
  content = content.replace(/^---\n[\s\S]*?\n---\n/, '');

  // 2. Preserve fenced code blocks
  const codeBlocks = [];
  content = content.replace(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, (block) => {
    codeBlocks.push(block);
    return `\u0000CODE_BLOCK_${codeBlocks.length - 1}\u0000`;
  });

  // 3. Remove MDX imports & <Head>
  content = content.replace(/^import\s+.*?from\s+['"].*?['"];?\s*$/gm, '');
  content = content.replace(/<Head>[\s\S]*?<\/Head>/g, '');

  // 4. Convert Docusaurus Tabs/TabItem -> readable markdown
  content = content.replace(/<Tabs[^>]*>([\s\S]*?)<\/Tabs>/g, (_, tabsContent) => {
    const out = [];
    const tabRe = /<TabItem\s+([^>]*)>([\s\S]*?)<\/TabItem>/g;
    let m;
    while ((m = tabRe.exec(tabsContent)) !== null) {
      const attrs = m[1];
      const labelMatch = attrs.match(/label=["']([^"']*)["']/);
      const valMatch = attrs.match(/value=["']([^"']*)["']/);
      const label = labelMatch ? labelMatch[1] : valMatch ? valMatch[1] : 'Option';
      const cleanBody = m[2]
        .split('\n')
        .map((l) => l.replace(/^\s{4}/, ''))
        .join('\n')
        .trim();
      out.push(`**${label}:**\n\n${cleanBody}`);
    }
    return out.join('\n\n---\n\n');
  });

  // 5. Convert details/summary
  content = content.replace(
    /<details>\s*<summary>(?:<strong>)?([^<]+)(?:<\/strong>)?<\/summary>([\s\S]*?)<\/details>/g,
    (_, summary, body) => `### ${summary.trim()}\n\n${body.trim()}`
  );

  // 6. Strip remaining React components
  content = content.replace(/<[A-Z][a-zA-Z]*[\s\S]*?(?:\/>|<\/[A-Z][a-zA-Z]*>)/g, '');

  // 7. Convert relative markdown links -> canonical https://fluence.ai/docs/...md
  content = content.replace(/\[([^\]]*)\]\((\.[^)]*\.md(?:#[^)]*)?)\)/g, (_, text, relLink) => {
    const resolved = path.posix.normalize(path.posix.join(fileDir, relLink));
    return `[${text}](${BASE_URL}/${resolved})`;
  });

  // 8. Convert relative assets -> /docs/<dir>/assets/...
  content = content.replace(
    /!\[([^\]]*)\]\((?:\.\/)?assets\/([^)]+)\)/g,
    (_, alt, filename) => `![${alt}](${DOCS_BASE}/${fileDir}assets/${filename})`
  );

  // 9. Restore code blocks
  content = content.replace(/\u0000CODE_BLOCK_(\d+)\u0000/g, (_, idx) => codeBlocks[Number(idx)]);

  return content.replace(/^\s*\n/, '').trimEnd() + '\n';
}

function writeMeta(relDir, data) {
  const dest = path.join(CONTENT_OUT, relDir, 'meta.json');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function slugSegment(docId) {
  return path.posix.basename(docId);
}

function buildMetaFromSidebar(sectionKey, items) {
  const secMeta = SECTION_META[sectionKey] || {};
  const pages = [];
  const labelOverrides = secMeta.categoryLabels || {};

  for (const item of items) {
    if (typeof item === 'string') {
      if (isExcluded(`${item}.md`)) continue;
      pages.push(slugSegment(item));
    } else if (item && item.type === 'category') {
      const childPages = [];
      let childDir = null;
      for (const child of item.items || []) {
        if (typeof child === 'string') {
          if (isExcluded(`${child}.md`)) continue;
          childDir ??= path.posix.dirname(child);
          childPages.push(slugSegment(child));
        }
      }
      if (childPages.length === 0) continue;
      if (labelOverrides[item.label]) {
        pages.push(labelOverrides[item.label]);
      }
      const dirName = path.posix.basename(childDir);
      pages.push(dirName);
      writeMeta(childDir, {
        title: item.label,
        pages: childPages,
      });
    }
  }

  writeMeta(sectionKey, {
    ...(secMeta.title ? { title: secMeta.title } : {}),
    ...(secMeta.description ? { description: secMeta.description } : {}),
    ...(secMeta.icon ? { icon: secMeta.icon } : {}),
    ...(secMeta.root ? { root: true } : {}),
    pages,
  });
}

function formatSectionName(key) {
  return key
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function readSpecial(sectionKey, filename) {
  const p = sectionKey ? path.join(DOCS_SRC, sectionKey, filename) : path.join(DOCS_SRC, filename);
  if (fs.existsSync(p)) return fs.readFileSync(p, 'utf8').trim();
  return null;
}

function buildLlmsItems(items) {
  const lines = [];
  for (const item of items) {
    if (typeof item === 'string') {
      if (isExcluded(`${item}.md`)) continue;
      const mdPath = path.join(DOCS_SRC, `${item}.md`);
      const actual = fs.existsSync(mdPath) ? mdPath : path.join(DOCS_SRC, `${item}.mdx`);
      const { title, description } = extractTitleAndDescription(actual);
      const displayTitle = title || path.posix.basename(item);
      const url = `${BASE_URL}/${item}.md`;
      lines.push(description ? `- [${displayTitle}](${url}): ${description}` : `- [${displayTitle}](${url})`);
    } else if (item && item.type === 'category') {
      const childLines = buildLlmsItems(item.items || []);
      if (childLines.length === 0) continue;
      lines.push('');
      lines.push(`### ${item.label}`);
      lines.push(...childLines);
    }
  }
  return lines;
}

function collectOrderedDocIds(items, out = []) {
  for (const item of items) {
    if (typeof item === 'string') {
      if (!isExcluded(`${item}.md`)) out.push(item);
    } else if (item && item.type === 'category') {
      collectOrderedDocIds(item.items || [], out);
    }
  }
  return out;
}

function main() {
  cleanGeneratedOutputs();

  const sidebars = require(path.join(ROOT, 'sidebars.js'));
  const sectionKeys = Object.keys(sidebars);

  // Copy image assets
  copyAssets(DOCS_SRC);

  // Convert docs -> content/docs/*.mdx and clean .md twins in public/
  const docFiles = walkDocs(DOCS_SRC);
  const fullLlmsParts = new Map();

  for (const relPath of docFiles) {
    const absPath = path.join(DOCS_SRC, relPath);
    const raw = fs.readFileSync(absPath, 'utf8');
    const fallbackTitle = path.posix.basename(relPath).replace(/\.mdx?$/, '');

    const mdxContent = convertToMdx(raw, relPath, fallbackTitle);
    const mdxDest = path.join(CONTENT_OUT, relPath.replace(/\.mdx?$/, '.mdx'));
    fs.mkdirSync(path.dirname(mdxDest), { recursive: true });
    fs.writeFileSync(mdxDest, mdxContent, 'utf8');

    const cleanedMd = cleanMarkdownForDisplay(raw, relPath);
    const mdDest = path.join(PUBLIC_OUT, relPath.replace(/\.mdx?$/, '.md'));
    fs.mkdirSync(path.dirname(mdDest), { recursive: true });
    fs.writeFileSync(mdDest, cleanedMd, 'utf8');

    const docId = relPath.replace(/\.mdx?$/, '');
    fullLlmsParts.set(docId, cleanedMd);
  }

  // Generate meta.json files matching sidebars.js
  writeMeta('', { pages: sectionKeys });
  for (const key of sectionKeys) {
    buildMetaFromSidebar(key, sidebars[key]);
  }

  // Generate per-section llms.txt & root llms.txt
  for (const key of sectionKeys) {
    const override = readSpecial(key, 'llms_txt_override.md');
    let text;
    if (override) {
      text = `${override}\n`;
    } else {
      const includeHead = readSpecial(key, 'llms_txt_include_head.md');
      const lines = includeHead ? [includeHead, ''] : [`# ${formatSectionName(key)}`, ''];
      lines.push('## Docs');
      lines.push(...buildLlmsItems(sidebars[key]));
      lines.push('');
      text = lines.join('\n');
    }
    const dest = path.join(PUBLIC_OUT, key, 'llms.txt');
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, text, 'utf8');
  }

  const rootOverride = readSpecial(null, 'llms_txt_override.md');
  let rootLlms;
  if (rootOverride) {
    rootLlms = `${rootOverride}\n`;
  } else {
    const rootHead = readSpecial(null, 'llms_txt_include_head.md');
    const lines = rootHead ? [rootHead, ''] : ['# Fluence Docs', ''];
    lines.push('## Sections');
    for (const key of sectionKeys) {
      lines.push(`- [${formatSectionName(key)}](${BASE_URL}/${key}/llms.txt)`);
    }
    lines.push('');
    rootLlms = lines.join('\n');
  }
  fs.writeFileSync(path.join(PUBLIC_OUT, 'llms.txt'), rootLlms, 'utf8');

  // Generate llms-full.txt & sitemap.xml in sidebar order
  const orderedIds = [];
  for (const key of sectionKeys) {
    collectOrderedDocIds(sidebars[key], orderedIds);
  }

  const llmsFullChunks = [];
  const sitemapEntries = [];
  for (const docId of orderedIds) {
    const url = `${BASE_URL}/${docId}`;
    sitemapEntries.push(`  <url>\n    <loc>${escapeXml(url)}</loc>\n  </url>`);
    const mdBody = fullLlmsParts.get(docId);
    if (mdBody) {
      llmsFullChunks.push(`<!-- source: ${url}.md -->\n\n${mdBody.trimEnd()}`);
    }
  }

  fs.writeFileSync(path.join(PUBLIC_OUT, 'llms-full.txt'), `${llmsFullChunks.join('\n\n---\n\n')}\n`, 'utf8');
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapEntries.join('\n')}\n</urlset>\n`;
  fs.writeFileSync(path.join(PUBLIC_OUT, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(`[prepare-docs] Generated ${docFiles.length} pages, ${orderedIds.length} sitemap URLs, and llms.txt indexes.`);
}

main();
