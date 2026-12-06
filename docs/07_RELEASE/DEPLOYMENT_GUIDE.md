# Deployment Guide — Cloudflare Pages (direct upload)

Decision: D19 (2026-12-06). The app is a set of static files; Cloudflare Pages only serves them.
Diary data never reaches Cloudflare — it stays in the browser on the user's device.

## One-time setup (Product Owner)

1. Create a free account at `dash.cloudflare.com` (the PO creates and owns it; no payment method needed).
2. In the dashboard: **Workers & Pages → Create → Pages → Upload assets** (labels may differ slightly).
3. Project name: `food-diary` → the address becomes `https://food-diary.pages.dev`
   (if the name is taken Cloudflare suggests another; record the final address below).
4. If Web Analytics is offered, leave it **off** (NFR-002).

Final address: **https://fooddiary.my-food-diary.workers.dev** (first deployed 2026-12-06 by the PO through the
dashboard upload; worker renamed `(earlier name)` → `fooddairy` → `fooddiary` and account subdomain
`(earlier name)` → `my-food-diary` the same day, D21). Earlier addresses no longer respond. Cloudflare now places dashboard uploads under **Workers** (static
assets) rather than the classic Pages product; `_headers` works the same way there (verified).

Note: the diary is stored per address. If the address (worker name or `workers.dev` subdomain) is
ever changed, move the data with **Backup → Restore**.

## Every deployment

1. Make sure everything passes:
   ```
   npm run typecheck && npm test && npm run build
   ```
2. In the Cloudflare dashboard open the project (**Workers & Pages** → the app) and upload a new
   version: drag the **`dist` folder only** (11 files) — never the project folder, which contains
   thousands of tool files and exceeds the 1000-file upload limit → **Deploy**.
3. Open the address, check the diary loads, then record the deployment in `CHANGELOG.md`.
4. On the phone, open the app twice while online so the new version is fully cached for offline use.

Before releasing a new version: bump `version` in `package.json` and `CACHE_VERSION` in
`public/sw.js`, so phones pick up the update and old cached files are removed.

## What the build contains

| File                             | Purpose                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `index.html`, `assets/`          | The app (hashed file names)                                                                                                    |
| `sw.js`                          | Offline service worker                                                                                                         |
| `manifest.webmanifest`, `icons/` | Install-to-home-screen metadata and icons                                                                                      |
| `_headers`                       | Cloudflare response headers: CSP and security headers; `no-cache` for the app shell and `sw.js`, long-term cache for `assets/` |

## Installing on the phone

- **iPhone:** open the address in **Safari** → Share → **Add to Home Screen**.
- **Android:** open the address in **Chrome** → menu → **Install app** (or the install banner).

The diary is stored per address. Changing to a different address later means moving data with
**Backup → Restore** (Settings → Backup & data).

## Rollback

Cloudflare keeps previous deployments: project → Deployments → choose an older one → **Rollback**.
Diary data is unaffected by rollbacks.

## Alternative (not set up)

Command-line deployment with `npx wrangler pages deploy dist` is possible later; it adds a
login step and a tool dependency, so it was not introduced in v0.1.
