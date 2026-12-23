#!/usr/bin/env node
// Detects a web project's framework and where an analytics <script> belongs. Read-only; prints JSON.
// Usage: node detect.mjs [project-dir]
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] ?? process.cwd();
const has = (p) => existsSync(join(root, p));
const first = (...ps) => ps.filter(has);
let pkg = {};
try { pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8")); } catch {}
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const dep = (n) => n in deps;
const glob = (dir, re) => { try { return readdirSync(join(root, dir)).filter((f) => re.test(f)).map((f) => join(dir, f)); } catch { return []; } };

function detect() {
  if (dep("next")) {
    const app = first("app/layout.tsx", "app/layout.jsx", "app/layout.js", "src/app/layout.tsx", "src/app/layout.jsx", "src/app/layout.js");
    const pages = first("pages/_app.tsx", "pages/_app.jsx", "pages/_app.js", "src/pages/_app.tsx", "src/pages/_app.jsx", "src/pages/_app.js");
    if (app.length) return { framework: "next-app", snippet: "next", files: app, also: pages };
    return { framework: "next-pages", snippet: "next", files: pages };
  }
  if (dep("nuxt")) return { framework: "nuxt", snippet: "html", files: first("nuxt.config.ts", "nuxt.config.js") };
  if (dep("@sveltejs/kit")) return { framework: "sveltekit", snippet: "html", files: first("src/app.html") };
  if (dep("astro")) return { framework: "astro", snippet: "html", files: [...glob("src/layouts", /\.astro$/)] };
  if (dep("@remix-run/react") || dep("@react-router/dev")) return { framework: "remix", snippet: "html", files: first("app/root.tsx", "app/root.jsx") };
  if (dep("gatsby")) return { framework: "gatsby", snippet: "html", files: first("gatsby-ssr.js", "gatsby-ssr.tsx") };
  if (dep("vite") || dep("react-scripts")) return { framework: dep("react") ? "vite-react" : "vite", snippet: "react", files: first("index.html", "public/index.html") };
  if (has("layout/theme.liquid")) return { framework: "shopify-theme", snippet: "shopify", files: ["layout/theme.liquid"] };
  if (has("style.css") && (has("functions.php") || has("header.php"))) return { framework: "wordpress-theme", snippet: "wordpress", files: first("functions.php", "header.php") };
  if (has("wp-config.php") || has("wp-content")) return { framework: "wordpress-site", snippet: "wordpress", files: glob("wp-content/themes", /^[^.]/).map((t) => join(t, "functions.php")) };
  const ssg = first("_includes/head.html", "layouts/partials/head.html", "_layouts/default.html", "_includes/base.njk", "src/_includes/base.njk");
  if (ssg.length) return { framework: "static-site-generator", snippet: "html", files: ssg };
  const html = [...glob(".", /\.html$/), ...glob("public", /\.html$/)];
  if (html.length) return { framework: "html", snippet: "html", files: html };
  return { framework: "unknown", snippet: "html", files: [] };
}

const out = detect();
// Existing tags or analytics to respect (only a quick look at the candidate files).
const notes = [];
for (const f of [...out.files, ...(out.also ?? [])]) {
  try {
    const text = readFileSync(join(root, f), "utf8");
    if (/data-site=|\/s\.js/.test(text)) notes.push(`${f}: already has a data-site/s.js tag`);
    if (/datafa\.st|data-website-id/.test(text)) notes.push(`${f}: DataFast tag present (see tracepaid-migrate-from-datafast)`);
    if (/googletagmanager|gtag\(|plausible|umami|posthog/i.test(text)) notes.push(`${f}: other analytics present`);
  } catch {}
}
console.log(JSON.stringify({ root, ...out, notes }, null, 2));
