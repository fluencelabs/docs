# Fluence Docs

Fluence Docs are built with [Next.js](https://nextjs.org/) and [Fumadocs](https://fumadocs.dev/) as a static export served at `https://fluence.ai/docs`.

## Contributing

- Markdown sources live under `docs/` and navigation order is defined in `sidebars.js`. Never name a doc file `index.md` inside a subdirectory; name it after the section or topic instead.
- Historical page redirects live in `nginx/default.conf`. When moving or removing a published page, keep a permanent redirect from the old URL and its `.md` twin.
- Keep images sparse and place them inside an `assets/` folder beside the doc (`![short description](./assets/example.png)`). Compress PNG/SVG/WebP assets before committing.
- Use permalinks for GitHub references, sentence case for headings without skipped heading levels, and plain `sh` code blocks without `$` prompts or pasted output.
- The build runs `scripts/prepare-docs.mjs` automatically before TypeScript checks and Next.js static export to:
  - convert `docs/` pages (including `:::` callouts and `<Tabs>`/`<TabItem>` blocks) into Fumadocs MDX under `content/docs/`;
  - copy raw cleaned `.md` versions of every published page to `/docs/<path>.md`;
  - generate `/docs/llms.txt`, section `llms.txt` files, `/docs/llms-full.txt`, and `/docs/sitemap.xml` from `sidebars.js` and `llms_txt_include_head.md` / `llms_txt_override.md`;
  - copy `assets/` directories alongside the exported docs.

## Installation

```sh
npm ci
```

## Local Development

```sh
npm run dev
```

## Verification

```sh
npm run gate
```

`npm run gate` runs `prepare-docs`, `next typegen`, `tsc --noEmit`, `next build` (static export to `out/`), and `scripts/verify-export.mjs`.
