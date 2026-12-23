---
name: tracepaid-install
description: Installs Tracepaid web analytics in the current codebase. Detects the framework (Next.js, Vite/React, Astro, SvelteKit, Nuxt, Remix, plain HTML, WordPress or Shopify theme), adds the tracking script in the app's document head, optionally sets up the first-party proxy, tags signup/checkout/CTA goals, wires revenue from the payment provider, and confirms the first pageview. Use when the user asks to add, install, set up or fix Tracepaid tracking, goals or revenue attribution in a website.
---

# Install Tracepaid

Work in the user's repository. Change as little as possible, follow the project's conventions, and show the diff before anything irreversible (deploys, secrets).

## 0. Access

Use the Tracepaid MCP tools (`list_sites`, `create_site`, `get_install_snippet`, `check_installation`, `create_funnel`, `set_goal_settings`, `add_note`). If they are not connected, connect them:
- Claude Code: `claude mcp add --transport http tracepaid https://app.tracepaid.com/mcp`, then `/mcp` to sign in. Any other client takes the same URL and signs in with OAuth.
- A client without OAuth, or CI: a key from Settings → API keys, sent as `Authorization: Bearer <key>`.

The user picks **Read and write** and all sites on the consent page if you should add a site. Read keys (`tp_r_…`) can do every step except creating sites, funnels and goal settings; those need a write key (`tp_w_…`), and `create_site` needs one that covers all sites. Never put an API key in client code or commit it.

## 1. Site id: never invent one

The `data-site` value must be a real site id. Get it one of these ways, in order:
1. The user gives it, or the repo already has a Tracepaid tag: reuse that id.
2. `list_sites` shows a site whose domain matches the project (check the production domain in config, `package.json` `homepage`, CNAME, `astro.config` `site`, env files). Confirm with the user if more than one could fit.
3. Ask the user, then `create_site {domain, timezone}`. Ask for the timezone (it defines "today" in reports); don't assume UTC.

## 2. Detect the framework

Run `node <this skill>/scripts/detect.mjs [repo-dir]`. It prints JSON with `framework` and the files where the tag belongs, from `package.json` dependencies and marker files. Check its answer by opening those files. For a monorepo, run it in the app that serves the site.

## 3. Add the script

Call `get_install_snippet {site, framework}` (`html`, `next`, `react`, `wordpress`, `shopify`, `webflow`, `framer`, `gtm`) and use its `script_src` and code exactly. Placement per framework, including Astro, SvelteKit, Nuxt, Remix, Next.js Pages Router and Shopify, is in [references/frameworks.md](references/frameworks.md). Rules:
- One tag, loaded on every page, in the shared layout or document head. Search first (`grep -r "data-site\|s.js"`) so you never add a second copy.
- Respect existing head management (next/script, `<svelte:head>`, `useHead`, Helmet, a consent manager). Add the tag next to existing analytics, under the same consent gate if there is one.
- If a Content-Security-Policy exists, add the script host to `script-src` and `connect-src` (not needed with the proxy).
- Migrating from DataFast? Use the `tracepaid-migrate-from-datafast` skill instead.

## 4. First-party proxy (optional, recommended)

Ad blockers block third-party analytics hosts. If the site runs on Cloudflare Workers or Next.js (middleware), offer to serve `/_a/s.js` and `/_a/e` from the site's own domain: see [references/proxy.md](references/proxy.md). The proxy secret comes from `get_install_snippet` (`proxy.secret`, write keys only) or the dashboard (Settings → Security). Store it as a server secret, never in client code. Skip the proxy on static hosts that can't set request headers.

## 5. Goals on obvious conversion points

Find the signup, checkout/purchase, trial start, contact/demo request and main CTA. For each, prefer markup over code:
- `data-tp-goal="signup"` on the button or link (params: `data-tp-goal-plan="pro"`).
- In code paths that complete after a request (form success, checkout redirect), call `window.tracepaid?.("signup", { plan: "pro" })`.
- After login, `window.tracepaid?.("identify", { user_id })` with the app's own opaque user id, never an email.
Goal names are lowercase `a-z 0-9 _ : -`, at most 64 characters. Fire the goal on success, not on click, when both exist. List what you tagged for the user. Optionally `set_goal_settings {kpi: true}` on the main goal and `create_funnel` for landing page → signup → purchase (write key). Details: [references/goals-and-revenue.md](references/goals-and-revenue.md).

## 6. Revenue

Detect **any** provider in dependencies, checkout links, payment creation and fulfillment handlers. Follow [references/goals-and-revenue.md](references/goals-and-revenue.md): pass `window.tracepaid?.visitorId` with the site's `payment_visitor_key`. Use native webhooks for Stripe, Polar, Lemon Squeezy, Paddle, Creem, Gumroad, Shopify, Dodo Payments, Razorpay, Paystack, Flutterwave, PayPal and Whop. For any other provider, wire `POST /api/v1/sites/<site>/payments` in the verified server payment-success handler. Never report one payment through both paths or create a payment flow the repo doesn't use.

## 7. Confirm

Deploy or run the site (on localhost: add `data-local` to the tag and ask the user to turn on "Accept localhost" in Settings → Exclusions), open a page, then call `check_installation {site}` until `installed: true`. If `rejected` is non-empty, follow its `hints`. Report: where the tag went, goals added, revenue wiring, proxy status, and the first pageview time. Don't claim success before `installed: true`. With write access, offer `add_note {text: "Tracepaid installed"}` so the first day is marked on the chart.
