---
name: tracepaid-migrate-from-datafast
description: Moves a website from DataFast to Tracepaid analytics - swaps the script while keeping every window.datafast goal call and data-fast-goal attribute working via data-alias="datafast", optionally dual-runs both tools, moves revenue attribution, and explains what history can be imported. Use when the user wants to switch, migrate or move from DataFast (datafa.st) to Tracepaid, or compare the two during a transition.
---

# Migrate from DataFast to Tracepaid

Run in the user's website repo. Goal calls do not need to change: Tracepaid reads DataFast's API shapes.

## 1. Find DataFast

`grep -rniE "datafa\.st|datafast|data-website-id|data-fast-goal|data-fast-scroll" --exclude-dir=node_modules .` Note:
- the script tag or injector (`data-website-id`, `data-domain`, any `data-api` proxy path),
- the queue stub (`window.datafast = window.datafast || function(){ (window.datafast.q = …).push(arguments) }`): keep it,
- goal calls (`window.datafast("signup", {...})`, `datafast("identify", {user_id})`) and `data-fast-goal` attributes: keep them,
- payment code sending `datafast_visitor_id` (cookie or metadata) and the DataFast payment webhook or API call,
- `localStorage.datafast_ignore` internal-traffic toggles.

## 2. Site id

Never invent one. `list_sites` (Tracepaid MCP) for a site with the same domain; otherwise ask the user for the domain's timezone (use the DataFast site's timezone so days line up) and `create_site {domain, timezone}` (all-sites write key). Without MCP: `node scripts/tp.mjs create-site <domain> --timezone <tz>` in the Tracepaid repo.

## 3. Swap the script

Get the tag from `get_install_snippet {site}` and add `data-alias="datafast"`:

```html
<script defer data-site="SITE" data-alias="datafast" src="SRC"></script>
```

`data-alias="datafast"` makes Tracepaid define `window.datafast`, drain the existing queue, and honour `datafast_ignore`. `data-fast-goal`, `data-fast-goal-*` and `data-fast-scroll` attributes work without the alias. Add `data-outbound` if DataFast tracked outbound clicks. Put the tag where the DataFast tag was (same consent gate). For framework placement and the first-party proxy (DataFast's `/js/script.js` proxy path becomes `/_a/s.js` + `/_a/e`), follow the `tracepaid-install` skill's references.

**Dual-run (recommended, 1-2 weeks):** keep DataFast, and load Tracepaid **before** it with both scripts non-async in insertion order (`async = false` when injected, or plain `defer` tags with Tracepaid first). Tracepaid then drains the queue and forwards later `datafast(...)` calls to the real DataFast. If DataFast loads first it drains the queue and Tracepaid misses early goals.

## 4. Revenue

Tracepaid doesn't read DataFast's visitor cookie for attribution: IDs from another tracker don't count.
- Pass `window.tracepaid?.visitorId` under the site's `payment_visitor_key` (default `tracepaid_visitor_id`). Preserve the old key during dual-run.
- Detect all providers. Use the `tracepaid-install` skill's [provider table](../tracepaid-install/references/goals-and-revenue.md) for Stripe, Polar, Lemon Squeezy, Paddle, Creem, Gumroad, Shopify, Dodo Payments, Razorpay, Paystack, Flutterwave, PayPal and Whop. Add the Tracepaid webhook separately. Otherwise POST `/api/v1/sites/<site>/payments` from the verified server payment-success handler with a site-scoped write key, stable transaction ID, visitor ID, gross major units and currency. Never send the same transaction to Tracepaid twice via different paths.
- During dual-run, send payments to both.

## 5. History

Signed-in members can import DataFast history themselves: **Settings → Import → DataFast**, paste a DataFast API key (plus the Website ID for `dft_` account keys) and pick a range. It runs in the background and brings in **daily aggregates only** (visitors, pageviews, visits, bounce, duration, plus visitors by page, source and country) for days before the first tracked day, so install Tracepaid first. Goals, revenue, journeys and filters are not imported. Agents can start it with `POST /api/v1/sites/<id>/import {provider:"DataFast", key, property?, months?}` from a signed-in session (API keys can't). Operators can still run `scripts/import-datafast.mjs`, which writes SQL for `wrangler d1 execute`.

## 6. Verify and cut over

1. `check_installation {site}` until `installed: true`; fix anything in `rejected`.
2. During dual-run compare daily in the same timezone: `get_overview`, `get_breakdown {dimension: "source"}`, `get_goals` vs DataFast. Expect Tracepaid visitors equal or a little lower over multi-day ranges (stored random id vs daily hash) and a few percent more pageviews behind the proxy (fewer ad-block losses). Investigate days off by more than about 15%.
3. Cut over: remove the DataFast script and webhook. `data-alias="datafast"` can stay forever; or rename calls to `window.tracepaid(...)` and drop it (then internal-traffic toggles should set `tp_ignore`).
4. Update the privacy page's analytics paragraph.
