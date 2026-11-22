# Focused on Tom

The active website uses **React 19, TypeScript, and Vite**. The migration preserves the existing design, local fonts, photographs, glass surfaces, hero choreography, stars, and responsive layouts.

## Local development

Use Node.js 22.12 or newer (Vercel uses the existing project runtime):

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:3851. All Minecraft pages use the same server.

```powershell
npm test
npm run typecheck
npm run build
npm run preview
```

The production build pre-renders all nine pages to HTML, then React hydrates them. This preserves immediate readable content, metadata, and crafting guides instead of waiting for JavaScript to draw the page. Each page loads its own component bundle.

## Source layout

- `frontend/src/pages/`: the home page, restored tools page, Minecraft hub, three mod pages, and three wikis as TSX.
- `frontend/src/components/`: shared navigation, project workbench, portfolio filters, grouped albums, photo viewer, contact card, and orange ticker.
- `frontend/src/lib/`: typed projects, gallery models, album grouping, contact validation/delivery, and mod search helpers.
- `frontend/src/motion/`: shared motion preferences and effects. The existing canvas drawing algorithms are retained as isolated JavaScript engines, with explicit cleanup when React unmounts them. React owns the UI and event state.
- `new-site/`: public styles, photographs, fonts, Minecraft textures, catalog, and logo. The old browser controllers are no longer shipped.
- `api/` and `scripts/`: existing server-side photo integration, preview processing, and sync jobs. Private keys remain on the server.

## Preserved connections and behavior

The bundled catalog contains all 531 Tom-attributed photographs. The portfolio refreshes through `/api/portfolio-photos` every 60 seconds while visible, retaining the snapshot if the live feed is unavailable. An open album stays stable during background refresh. All album photographs render without a load-more button; the browser loads offscreen image pixels as needed.

TE Visuals section labels, image sources, and purchase/licensing links remain intact. The viewer supports keyboard arrows, shared photo URLs, click-to-zoom, bounded dragging, closing from the space around a photo, and enlarged thumbnail previews. The mobile navbar retains capsule expansion before opening its hamburger menu.

Validation prevents invalid sends, duplicate sends are blocked, errors retain the draft, and a receipt appears only after provider confirmation. Tests use a fake transport and send no email.

Set `FOT_PORTFOLIO_READ_KEY` to the read-only value of `FOT_MANIFEST_READ_KEY` on TE Visuals. Use an ignored local environment file for development. No secret is included in Vite's browser bundle.

## Performance and tools

Scroll effects cache their elements, read geometry before changing styles, and skip unchanged updates. Reveal observers inspect newly added elements instead of rescanning the page when a counter changes. Album grids are memoized, so navigating the viewer does not rebuild hundreds of photo tiles. Background animation pauses behind an open gallery and when the page is hidden; offscreen hero animations also pause. Canvas resolution is capped for desktop and mobile while retaining the existing star effects and reduced-motion controls.

The same complete font faces are served as WOFF2, reducing their combined size from 602,236 to 202,268 bytes. Production builds combine each page's stylesheets in their original cascade order into one minified, content-hashed asset. Development retains individual stylesheets. A development-only timing output helps compare scroll updates and is removed from production builds.

`/tools/` restores the two original saved links in the current design. It is available directly at `/tools/` and retains noindex metadata and headers.

## Publishing

The existing Vercel project is `focusedontom` in `404twillcodes-projects`, and GitHub uses `404twillCODE/focusedontom`, branch `master`.

Vercel runs `npm run build` and serves `build/`, with the same server functions under `api/`. Automatic Git deployments remain disabled. After checks pass, commit and push, stage a manual production deployment with `--prod --skip-domain`, verify the pages and read-only photo APIs, then promote that exact build.

## Earlier websites

The retired copies are available in Git history. Their last active commits were `ffe49a2` for `legacy-site/` and `old/`, `c60df77` for `archives/`, and `29db5db` for `dist/`. Removing the trees from the active branch does not shrink `.git`; that would require a separate history rewrite.

Font licenses remain alongside the locally hosted fonts in `new-site/assets/fonts/`. See [PHOTO-SYNC.md](PHOTO-SYNC.md) for the feed contract.
