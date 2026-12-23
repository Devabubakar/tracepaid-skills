# Tool tips and pitfalls

## Shared arguments

- `period`: `today`, `yesterday`, `24h` (rolling), `7d`, `30d`, `90d`, `12mo`, `<N>d`, `<N>mo`, or `custom` with `from`/`to` (`YYYY-MM-DD`, inclusive, site timezone). Most tools default to `7d`; `from` and `to` alone mean `custom`; send both, and not with another period.
- `filters`: a list of `dim:op:value`. Ops: `is`, `is_not`, `contains`, `not_contains` (and `gt`, `gte`, `lt`, `lte` for numbers). Several values: `country:is:US,GB`. Several filters are ANDed.
  - Session dimensions: `source`, `channel`, `referrer`, `entry_page`, `exit_page`, `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `country` (ISO code, e.g. `US`), `region`, `city`, `device` (`desktop`, `mobile`, `tablet`), `browser`, `os`, `language`, `direct_type` (`typed`, `shared`), `visit_type`, `visit_count`.
  - Event dimensions: `page`, `hostname`, `goal`.
  - Goal params: `prop:<param>:is:<value>`.
  - Channels: `Direct`, `AI`, `Search`, `Social`, `Email`, `Paid`, `Referral`, `Campaign`. AI assistants (ChatGPT, Claude, Perplexity, Gemini, Copilot …) are their own channel, not Referral.
- Rates are fractions 0-1; durations are milliseconds (`*_ms`). Convert before writing them up.

## Tools

| Tool | Use it for | Watch out |
| --- | --- | --- |
| `get_overview` | Headline KPIs with `previous` and `change` | `change` is relative; quote both values. Partial periods are compared to the same elapsed time. |
| `get_timeseries` | Shape over time, the day a change started | `hour` ranges max 31 days, `minute` 24 hours. |
| `get_breakdown` | Top values of a dimension, with revenue where known | Default limit 20. Session dimensions count each visitor once per value; `page` counts a visitor on every page they saw, so page rows don't add up to the total. |
| `get_goals` | Completions, converting visitors, rate, params | Names are the event names the site sends; `label` (if set) is the display name. Hidden goals are included with `hidden: true`. |
| `signups` | Accounts created (Supabase) and subscribers added (Resend), what brought them and how many paid | Needs one of them connected; `signups` or `subscribers` is null until then. Whole site, no filters. `value: null` is unknown (no matched visit), `""` is Direct: never merge the two. Prefer it to a `signup` goal, which ad blockers undercount. |
| `get_revenue` | Revenue, payers, paid conversion; `by` + `model` | `model`: `last` (default), `first`, `last_non_direct`. Revenue is by payment time; net of refunds. |
| `list_payments` | Recent payments and the source credited | Amounts are major units. |
| `path_to_purchase` | Days/visits to buy, found-by vs closed-by source | Only customers whose first payment is in the period. |
| `lifetime_value` | Value per first source, repeat rate | Cohort = customers acquired in the period. |
| `get_funnel` / `list_funnels` | Step conversion, drop-off, where droppers went | A step counts only after the previous one, within the range. Step revenue must not be summed. |
| `create_funnel` / `edit_funnel` / `delete_funnel` | Save, change or remove a funnel | Write access. New steps replace all the old ones; a deleted funnel can't be restored, so confirm first. |
| `goal_paths` | What people did before a goal or payment | First completion per visitor in the period, 50 at a time. |
| `visitor_likelihood` | One visitor's chance of paying against the site's average, and why | An estimate. `learning` means too few buyers to judge. |
| `list_experiments` / `get_experiment` | A/B tests, and which version wins | `winner: null` means too early: say so instead of picking the higher number. |
| `get_benchmarks` | How the site compares with similar ones, per channel | Last 30 days. The owner has to join in the dashboard. |
| `ai_answer_checks` | Whether ChatGPT and Perplexity mention or cite the site, and who they name instead | Weekly answers to the owner's own questions, not traffic. |
| `get_alerts` | A checkout that stopped producing sales, or an unusual move and its likely cause | `null` is good news only if that check is on (`watching`). |
| `get_discovery` | AI vs search referrals, losing pages, pages without conversions | Without `goal`, "converted" means 2+ pageviews in a visit. Not citations. |
| `get_ai_crawls` | Bot requests by purpose, failing URLs (`pages: "errors"`) | Crawls are not visits. |
| `list_visitors` / `get_visitor_journey` | Individual journeys, interests (read most, skipped, stuck), a buyer's path | Use sparingly; summarise, don't dump personal data. |
| `list_links` / `create_link` | Links ranked by net revenue and revenue per click; make a new one before sharing a page | No segment filters. `create_link` needs write access and a page on the site's own domain. |
| `list_partners` | Partner clicks, visitors, sales and monthly commissions | Amounts in hundredths; keep currencies separate. Negative pending means recovery due. |
| `daily_insights` | What stands out today: buyers close to paying, engagement, sources and pages on the move, sales pace, records, waste | Start here for "how are we doing?". Whole site, no filters. Titles reword daily; `key` is stable: pass it as `story` for the numbers, days, sources, pages and people behind a finding. Quote `detail` for the numbers. |
| `peak_hours` | When visits and sales happen | Site timezone. |
| `what_they_read` | Reading time and scroll, buyers vs everyone else | Needs enough buyers to mean anything. |
| `buyer_interests` | Topic shares, lift and popular pages without buyers | Net revenue after reading overlaps across topics. |
| `ai_search_revenue` | Per AI assistant: crawler hits vs visitors vs revenue; pages crawled vs pages bought from | Crawls are not visits. |
| `search_terms` | Google keywords and landing pages ranked by revenue; optional `currency` | Visitors, payers and revenue per query are estimates by page click share. Use `pages` for revenue per visitor and top keywords. Needs Search Console. |
| `buyer_behaviour` | Time and visits to first payment, almost-buyers, refund rate by source, purchase heatmap, new vs returning | Almost-buyers need a checkout goal. |
| `list_customers` | Best, newest or latest customers with lifetime value and first source | Names are made-up aliases. |
| `revenue_retention` / `get_retention` | Customers who keep paying, by channel; visitors who come back, by week | One currency at a time. The latest cohort is partial. |
| `list_notes` / `add_note` / `edit_note` / `delete_note` | Launches, deploys and mentions on the chart; mark, reword or remove one | Changes need write access. |
| `list_replays` / `get_replay` | Recordings with a link to watch, and one recording's pages, goals and payments | Only if session replay is on. |
| `outbound_clicks` | External links visitors click, and how many later paid | |
| `get_realtime` | Who's on the site now | Last 10 minutes; not for trends. |
| `get_ad_spend` | Meta, Google and TikTok Ads spend per campaign | USD; selected campaigns only. `breakdown: "ad"` adds Meta ads. Use `get_breakdown` with `utm_content` for cost per visitor. |
| `check_installation` | Is tracking healthy: last pageview, rejected events | Check this first when numbers fall off a cliff. |

## Pitfalls

- Comparing a period that includes days before the site existed, or imported DataFast days (daily totals only: no goals, filters or journeys for those days).
- Treating unique visitors over several days as the sum of daily visitors.
- Reading a 100% change on 2 → 4 conversions as a trend.
- Mixing currencies.
- Blaming a channel for a drop that is a tracking change (renamed goal, removed tag on some pages, new exclusion).
- Calling AI crawler hits "AI traffic". AI traffic is `channel:is:AI` referrals.
