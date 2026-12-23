# Goals and revenue

## Goals

There is nothing to create up front: a goal exists once the site sends it. Three ways:

| Way | Example |
| --- | --- |
| Markup (click) | `<button data-tp-goal="signup" data-tp-goal-plan="pro">` |
| Markup (scroll into view) | `<section data-tp-scroll="pricing_seen">` |
| JavaScript | `window.tracepaid?.("checkout_started", { plan: "pro" })` |

- Names: lowercase letters, digits, `_ : -`, up to 64 characters (spaces become `_`). Up to 10 params per goal, string, number or boolean values.
- `data-fast-goal` / `data-fast-goal-*` also work (DataFast markup).
- The optional chaining (`?.`) keeps the app working when an ad blocker stops the script. In TypeScript add `declare global { interface Window { tracepaid?: ((name: string, params?: Record<string, string | number | boolean>) => void) & { visitorId?: string } } }` once.
- Where to look: signup/register forms and their success handlers, auth callbacks (first login = `signup`), checkout buttons and "Buy"/"Upgrade" links, pricing CTAs, contact/demo forms, newsletter forms. `grep -rniE "signup|sign-up|register|checkout|subscribe|upgrade|pricing|contact|demo" src app components pages`.
- Prefer one goal per real outcome (`signup`, `checkout_started`, `purchase`, `demo_requested`) over a goal per button.
- Identify signed-in users: `window.tracepaid?.("identify", { user_id: user.id })` with the app's opaque id. Never send emails or names.
- Server-side goals (an event that only the server sees) can be sent with `POST /api/v1/sites/<site>/goals {event_id, name, tracepaid_visitor_id}` and a write key; it needs a browser session in the preceding 12 hours. Only add this if the user asks.

After tagging, with a write key: `set_goal_settings {site, goal: "signup", label: "Sign up", kpi: true}` pins the main goal, and `create_funnel {site, name: "Signup", steps: [{type: "page", value: "/pricing"}, {type: "goal", value: "signup"}]}` saves a funnel. Steps: `type` page or goal, `match` is/contains/starts_with, 2-8 steps.

## Revenue

Inspect checkout creation, hosted links and verified success handlers, including providers not listed here. Read `window.tracepaid?.visitorId` in the browser; for server checkouts pass it with the checkout request and validate it as a short string. Never block checkout if missing. `key` below is the site's `payment_visitor_key` from `get_install_snippet` → `options.revenue` (default `tracepaid_visitor_id`). Merge without replacing existing metadata. Pass an opaque user id matching `identify` where possible; never put email in metadata.

### Native webhooks

For each supported provider use **one** reporting path. Check existing connections first. Add a separate endpoint `https://app.tracepaid.com/webhooks/<slug>/<site>` when authorized, or give the owner the URL and events. Keep existing fulfillment endpoints. Have the signed-in owner save the secret directly in Tracepaid → Revenue; never request or print secrets. Gumroad is the private URL exception.

| Provider / slug | Where to put the visitor id | Events |
| --- | --- | --- |
| Stripe `stripe` | Checkout `metadata[key]`, also `subscription_data.metadata[key]` for subscriptions | `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `invoice.paid`, `charge.refunded` |
| Polar `polar` | `metadata[key]` | `order.paid`, `order.refunded` |
| Lemon Squeezy `lemonsqueezy` | `checkout_data.custom[key]` or `checkout[custom][key]` URL parameter | `order_created`, `subscription_payment_success`, `order_refunded`, `subscription_payment_refunded` |
| Paddle `paddle` | `customData[key]` in JS or `custom_data[key]` via API | `transaction.completed`, `adjustment.created`, `adjustment.updated` |
| Creem `creem` | `metadata[key]` | `checkout.completed`, `subscription.paid`, `refund.created` |
| Gumroad `gumroad` | Tracker tags product and checkout links automatically; no extra snippet | Private Ping URL from Revenue → Settings → Advanced → Ping |
| Shopify `shopify` | Cart `attributes[key]` via `cart/update.js` before checkout | JSON `orders/paid`, `refunds/create` |
| Dodo Payments `dodo` | Checkout Session `metadata[key]` or payment link query parameter `metadata_<key>` | `payment.succeeded`, `refund.succeeded` |
| Razorpay `razorpay` | Payment and subscription `notes[key]`, not just order notes | `payment.captured`, `subscription.charged`, `refund.processed` |
| Paystack `paystack` | `metadata[key]` (stringify for transaction initialization); use a dedicated `whsec_` signing secret, not the API key | `charge.success`, `refund.processed` |
| Flutterwave `flutterwave` | `meta[key]`; include `meta.payment_plan` for recurring charges; save the secret hash | `charge.completed`, refunds (`refund.completed` on v4) |
| PayPal `paypal` | Unused purchase unit or subscription `custom_id` set to `key + "=" + visitorId`; save the live webhook ID | `PAYMENT.CAPTURE.COMPLETED`, `PAYMENT.CAPTURE.REFUNDED`, `PAYMENT.SALE.COMPLETED`, `PAYMENT.SALE.REFUNDED` |
| Whop `whop` | Checkout configuration `metadata[key]` | `payment.succeeded`, `refund.created`, `refund.updated` |

### Any other provider

Check its docs and pass `metadata[key]`, or persist the visitor id against the order on the server if metadata is unavailable. Report only from the server's **verified payment-success handler**, never a redirect or browser callback. Recover the visitor id from the payment or order and convert gross amounts to major units per currency.

```ts
const response = await fetch(`${process.env.TRACEPAID_URL}/api/v1/sites/${SITE}/payments`, {
  method: "POST",
  headers: { authorization: `Bearer ${process.env.TRACEPAID_KEY}`, "content-type": "application/json" },
  body: JSON.stringify({
    transaction_id: invoiceOrOrderId,      // stable: retries are deduplicated
    provider: providerName,
    amount: grossInMajorUnits,
    currency: paymentCurrency,
    visitor_id: metadata?.[key] ?? order.visitorId,
    customer_id: appUserId,                // opaque id sent to identify(), never an email
    timestamp: new Date(paidAtMs).toISOString(),
    renewal: isRenewal,
  }),
});
if (!response.ok) throw new Error(`Payment reporting failed: ${response.status}`);
```

`TRACEPAID_KEY` is a **site-scoped write key** in a server env var. Refunds: send the same `transaction_id`, amount, currency and timestamp plus `refund_amount` (cumulative). Responses: 201 new, 200 duplicate, 409 conflict, 400 invalid. Isolate reporting from fulfillment, log failures without credentials or buyer data and retry transient errors with the same ID. If no authoritative handler exists, explain what is needed; don't invent a checkout.

`check_installation` shows `revenue_connected: true` after setup and `payments: true` once the first payment arrives. Confirm the sale once, attribution, retry deduplication and refund against test data.
