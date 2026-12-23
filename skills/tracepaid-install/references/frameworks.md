# Where the tag goes

`SITE` is the site id and `SRC` is `script_src` from `get_install_snippet` (or `/_a/s.js` with the proxy). The plain tag:

```html
<script defer data-site="SITE" src="SRC"></script>
```

The script tracks client-side navigation itself (history API), so SPA routers need nothing extra. Add `data-local` only while testing on localhost.

## Next.js

**App Router** (`app/layout.tsx|jsx`, or `src/app/…`): the `next` snippet from `get_install_snippet`:

```tsx
import Script from "next/script";
// inside <html>: <head><Script data-site="SITE" src="SRC" strategy="afterInteractive" /></head>
```

If the layout has no `<head>`, put `<Script … />` inside `<body>`; next/script hoists it. If there's an existing analytics component (for example `components/Analytics.tsx`), add it there instead.

**Pages Router** (`pages/_app.tsx`): render `<Script data-site="SITE" src="SRC" strategy="afterInteractive" />` next to `<Component {...pageProps} />`. Don't put it in `_document.tsx`, where next/script only supports `beforeInteractive`.

## Vite / React SPA, Create React App, Vue SPA

`index.html` (project root for Vite, `public/index.html` for CRA), inside `<head>`.

## Remix / React Router 7 (framework mode)

`app/root.tsx`, inside `<head>` next to `<Meta />` and `<Links />`.

## Gatsby

`gatsby-ssr.js`: `export const onRenderBody = ({ setHeadComponents }) => setHeadComponents([<script key="tracepaid" defer data-site="SITE" src="SRC" />]);` (merge into an existing `onRenderBody`).

## Astro

The base layout used by every page (usually `src/layouts/Layout.astro` or `BaseLayout.astro`; find it with `grep -rl "<head" src/layouts src/components`), in `<head>`:

```astro
<script is:inline defer data-site="SITE" src="SRC"></script>
```

`is:inline` stops Astro from bundling it. If pages use different layouts, put it in a shared head component they all include.

## SvelteKit

`src/app.html`, inside `<head>` before `%sveltekit.head%`.

## Nuxt 3

`nuxt.config.ts`:

```ts
export default defineNuxtConfig({
  app: { head: { script: [{ src: "SRC", defer: true, "data-site": "SITE" }] } },
});
```

Merge into an existing `app.head.script` array rather than replacing it.

## Plain HTML / static site generators

Every page's `<head>`. Prefer the shared include or partial (`_includes/head.html` in Jekyll, `layouts/partials/head.html` in Hugo, `_layouts/`, `base.njk` in Eleventy). If pages are standalone files, add the tag to each and list them.

## WordPress theme

Use the `wordpress` snippet (a `wp_head` action) in the theme's `functions.php`, or in the child theme if one exists so updates don't wipe it. If the theme prints tags in `header.php`, adding the plain tag just before `wp_head();` also works. Don't edit a parent theme the user doesn't own.

## Shopify theme

`layout/theme.liquid`, just before `</head>`. Checkout pages on non-Plus stores don't load theme code, so track purchases with the revenue webhook, not a goal on the thank-you page.

## Webflow, Framer, Google Tag Manager

Not code in the repo: give the user the `webflow`, `framer`, `shopify` or `gtm` snippet and its `where` text from `get_install_snippet`. Framer and WordPress also have a plugin (paste the site ID); with the WordPress plugin, WooCommerce sales need only a site write key in its settings.
