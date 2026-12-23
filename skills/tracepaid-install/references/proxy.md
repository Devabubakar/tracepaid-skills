# First-party proxy

Serve the script and ingest from the site's own domain: `/_a/s.js` → `https://app.tracepaid.com/s.js`, `/_a/u.js` → `https://app.tracepaid.com/u.js` (loaded by `s.js` only on sites that connected Supabase, to link signups to visits) and `/_a/e` → `https://app.tracepaid.com/e`. The tag then becomes `<script defer data-site="SITE" src="/_a/s.js"></script>`; the script posts to `e` next to wherever it was loaded from.

The proxy must forward the visitor's IP and location in trusted headers and prove itself with the site's proxy secret. Without that, every visitor looks like the proxy's location.

| Header | Value |
| --- | --- |
| `x-tp-proxy` | The site's proxy secret (server env var, e.g. `TP_PROXY_SECRET`) |
| `x-tp-client-ip` | Visitor IP (used for IP exclusion and the fallback hash, never stored) |
| `x-tp-country`, `x-tp-region`, `x-tp-city` | Visitor geo; URI-encode region and city |
| `x-tp-lat`, `x-tp-lon` | Optional, for the live globe |

## Cloudflare Worker (the site's own Worker or a route like `example.com/_a/*`)

```ts
const TRACEPAID = "https://app.tracepaid.com";
async function analyticsProxy(req: Request, env: { TP_PROXY_SECRET: string }): Promise<Response> {
  const url = new URL(req.url);
  const path = url.pathname.slice("/_a".length); // "/s.js", "/r.js", "/u.js", "/e" or "/r"
  if (["/s.js", "/r.js", "/u.js"].includes(path)) return fetch(TRACEPAID + path, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (path !== "/e" && path !== "/r") return new Response("Not found", { status: 404 }); // page views, session recordings
  const cf = (req as any).cf ?? {};
  const h = new Headers({ "content-type": "text/plain", "user-agent": req.headers.get("user-agent") ?? "" });
  h.set("x-tp-proxy", env.TP_PROXY_SECRET);
  h.set("x-tp-client-ip", req.headers.get("cf-connecting-ip") ?? "");
  if (cf.country) h.set("x-tp-country", cf.country);
  if (cf.region) h.set("x-tp-region", encodeURIComponent(cf.region));
  if (cf.city) h.set("x-tp-city", encodeURIComponent(cf.city));
  if (cf.latitude && cf.longitude) (h.set("x-tp-lat", cf.latitude), h.set("x-tp-lon", cf.longitude));
  // The answer goes back as it is: a 200 tells s.js to load the session recorder.
  return fetch(TRACEPAID + path + url.search, { method: req.method, headers: h, body: req.method === "POST" ? req.body : undefined });
}
```

Call it first in `fetch` for paths starting with `/_a/`, then `npx wrangler secret put TP_PROXY_SECRET`. If a service worker caches same-origin JS, exclude `/_a/`.

## Next.js middleware (Vercel geo headers)

```ts
// middleware.ts (merge the matcher and logic into an existing middleware if there is one)
import { NextResponse, type NextRequest } from "next/server";
export const config = { matcher: ["/_a/:path*"] };
export function middleware(req: NextRequest) {
  const target = new URL(req.nextUrl.pathname.replace(/^\/_a/, ""), process.env.TRACEPAID_URL);
  const headers = new Headers(req.headers);
  headers.set("x-tp-proxy", process.env.TP_PROXY_SECRET!);
  headers.set("x-tp-client-ip", req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "");
  headers.set("x-tp-country", req.headers.get("x-vercel-ip-country") ?? "");
  headers.set("x-tp-region", req.headers.get("x-vercel-ip-country-region") ?? "");
  headers.set("x-tp-city", req.headers.get("x-vercel-ip-city") ?? "");
  headers.set("x-tp-lat", req.headers.get("x-vercel-ip-latitude") ?? "");
  headers.set("x-tp-lon", req.headers.get("x-vercel-ip-longitude") ?? "");
  return NextResponse.rewrite(target, { request: { headers } });
}
```

A plain `next.config.js` rewrite is fine for `/_a/s.js` but not for `/_a/e`: it would record the server's location. Off Vercel, map the host's own geo headers; if it has none, locations would be the server's, so prefer the direct `script_src` there.

## Elsewhere

Any server or edge function that can set request headers works the same way. On static hosting without functions, skip the proxy and use the direct `script_src`.
