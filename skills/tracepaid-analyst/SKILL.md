---
name: tracepaid-analyst
description: Answers website growth questions from Tracepaid analytics through its MCP tools - weekly check-ins, why traffic or conversions dropped, which channels bring revenue (with a credit model), AI assistant referrals, funnel leaks - and writes a short report with numbers and caveats. Use when the user asks how their site is doing, what changed, where visitors or sales come from, or wants an analytics report from Tracepaid.
---

# Tracepaid analyst

Answer with the user's own numbers, read live through the Tracepaid MCP tools (`list_sites`, `get_overview`, `get_breakdown`, …). If they are not connected, add the server `https://app.tracepaid.com/mcp` in your client and sign in (Claude Code: `claude mcp add --transport http tracepaid https://app.tracepaid.com/mcp`, then `/mcp`). Read only is enough for every report; notes, links and funnel changes need write access.

## Ground rules

- Start with `list_sites`; use the site id it returns and note the site's **timezone**. Every period and day label is in that timezone.
- Never report a number you didn't read from a tool. Quote the period and the comparison period for every change.
- Small numbers lie: under ~100 visitors or ~10 conversions per side, say the change is noise-prone and give absolute counts, not only percentages.
- `today` and the current week are partial. `get_overview` already compares against the same elapsed part of the previous period; for your own comparisons use whole days (`yesterday`, `custom` with `from`/`to`).
- Revenue with several currencies comes back with null totals and a `per_currency` list: report per currency, never sum.
- Tool-by-tool tips, filter syntax and pitfalls: [references/tools.md](references/tools.md).

## Playbooks

**Weekly check-in** (default when the user just asks "how are we doing?")
1. `get_overview {period: "7d"}`: visitors, visits, bounce, conversion, revenue, each with `change`.
2. `get_breakdown` for `channel`, `source`, `page` (limit 10), and `get_goals`.
3. `get_revenue {by: "source"}` if revenue exists; `get_discovery {view: "sources"}` for AI and search referrals.
4. Report the 3-5 things that moved most, one line each, with numbers.

**Why did traffic or conversions drop?**
1. Confirm the drop with `get_timeseries {interval: "day"}` over 30d: a single bad day, a step change, or a trend? Find the first day it changed.
2. Compare the drop window with the same-length window before it (custom `from`/`to`). Break down each window by `channel`, then `source`, `entry_page`, `country`, `device`, `browser`: the dimension whose rows explain most of the gap is the answer. `get_discovery {view: "losses"}` ranks entry pages that declined.
3. For conversions, separate traffic mix from rate: did converting sources shrink, or did the rate fall within the same sources? Use `get_goals` with filters per source/channel, and `get_funnel` for the steps.
4. `list_notes` for launches, deploys and Reddit mentions around the day it changed. `get_alerts` says whether checkout stopped producing sales. Check measurement before blaming the market: `check_installation` (rejected events, last pageview), a goal renamed in code (old goal stops, new appears in `get_goals`), a page path change, new exclusions.

**Which channels make money?**
- `get_revenue {by: "channel"}` then `{by: "source"}`, each with `model: "last"` (default), `"first"` and `"last_non_direct"`. Present first touch (who finds buyers) beside last touch (who closes). `path_to_purchase` gives days and visits to buy and found-vs-closed sources; `lifetime_value` gives value per first source.
- State the coverage: `attributed_payments` vs `unattributed_payments`. Unattributed revenue is not "Direct".
- With Meta, Google or TikTok Ads: `get_ad_spend` and `get_breakdown {dimension: "utm_campaign"}` for spend beside revenue; `get_overview` for ROAS and cost per sale.

**Who are my best customers, and do they stay?**
- `list_customers {sort: "ltv"}`, then `get_visitor_journey` with a `visitor_id` for how one of them found the site. `revenue_retention {by: "channel"}` shows which channels bring customers who keep paying; `get_retention` covers visitors.

**AI referrals**
- `get_breakdown {dimension: "source", filters: ["channel:is:AI"]}`, `get_discovery {view: "sources"}` (AI vs search, with conversions), `{view: "pages"}` for the pages AI sends people to.
- `get_ai_crawls` counts crawler requests (training, search indexing, user-triggered fetches). That is not citations or traffic; say so if you mention it.

**Funnel leaks**
- `list_funnels` then `get_funnel {funnel}`; or ad hoc `get_funnel {steps: "page:/pricing > goal:checkout_started > goal:purchase"}`. Report the step with the biggest `drop_off_rate` and absolute drop, `dropper_next_pages` (where they went instead), and `by: "source"` to see which sources leak most.
- `list_replays` gives recordings with a link to watch; pick visits that stopped at the worst step.
- `goal_paths` shows what the people who did finish had done first.
- `what_they_read` compares reading time and scroll of buyers vs non-buyers per page.
- `buyer_interests` compares topic reach among buyers and non-buyers. Check reader counts before recommending content; revenue overlaps across topics.

**AI and search**
- `ai_search_revenue` shows which AI assistants crawl, send visitors and bring revenue.
- `ai_answer_checks` shows whether ChatGPT and Perplexity mention the site, and which competitors they name.
- `search_terms` ranks Google queries by estimated revenue; `buyer_behaviour` shows how long and how many visits buying takes, and who almost bought.

## Report format

Short and skimmable: a one-line headline, 3-6 bullets with numbers and their comparison, then "Caveats" (small samples, partial periods, attribution coverage, currencies, imported days without detail) and 1-3 concrete next actions. Name the period and timezone at the top. After a launch or deploy, offer `add_note` so the next report can explain the change. Offer a table only when comparing more than three rows.
