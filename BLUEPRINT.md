# Rdelab Route Blueprint

## Mandatory implementation standard

These rules apply to every future page, component, and API route. A contribution that does not meet them should not be considered ready to merge or deploy.

### Shared layout and metadata

- Public pages must use `src/layouts/Layout.astro`; authenticated app pages must use `src/layouts/DashboardLayout.astro`.
- Supply a page-specific title and description through the shared layout. Private, authentication, and dashboard pages must remain `noindex`.
- Keep canonical, Open Graph, Twitter, favicon, and schema metadata consistent with the shared layout. Do not duplicate or hard-code page head markup.
- Reuse `src/components/Logo.astro` for the brand mark and wordmark in navigation, footers, authentication screens, and app shells.

### Cloudflare SSR and security

- Keep all server code compatible with the Cloudflare Workers runtime; do not introduce Node-only APIs into middleware, SSR routes, or API handlers.
- Anonymous, public, non-personalized GET HTML may use `Cache-Control: public, max-age=0, s-maxage=60, stale-while-revalidate=300`.
- Authentication, dashboard, account, personalized, API, non-GET/HEAD, error, and cookie-setting responses must use `Cache-Control: private, no-store, max-age=0`. Never cache user-specific state at the edge.
- Preserve the shared security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`, and a least-privilege `Permissions-Policy`.

### Resilience and interaction states

- Bound every upstream network request with an explicit `AbortController` timeout; propagate caller cancellation where applicable. Do not leave external or database requests unbounded.
- API failures must return structured JSON with an appropriate HTTP status. Client UI must present clear, actionable error feedback rather than blank content or success-shaped fallbacks.
- Async forms, searches, filters, dashboards, and tools must provide accessible loading, empty, success, and error states where relevant. Disable duplicate submissions while a request is in flight.
- Keep keyboard focus visible, controls usable on mobile, and honor `prefers-reduced-motion`.

### Brand and asset quality

- Use the bespoke Rdelab SVG mark and refined wordmark. Keep image geometry reserved with responsive aspect ratios and `object-cover`/`object-contain` as appropriate to prevent layout shift.
- Hero and brand-critical visuals should load eagerly with high priority only when they are above the fold; below-fold images should use `loading="lazy"` and `decoding="async"`.
- Use crisp, relevant imagery and custom inline SVGs where they improve the experience. Do not ship broken assets, generic placeholder avatars, stretched imagery, or unused icon/image packages.
- Prefer lightweight CSS and vanilla JavaScript; avoid adding dependencies for presentational effects and micro-interactions.
- Do not reintroduce prohibited legacy brand names or assets.

## Public utilities

- `/agreement` — Edge-rendered estimate generator with a selectively hydrated Preact calculator; writes agreement details to Supabase through a server API and passes only a short-lived, HTTP-only access token to `/agreement-success?id=...`. The success page reads through a token-checked RPC so public RLS access cannot expose other clients' data. Agreement details must not be stored in `localStorage`.
- `/agreement-success` — SSR agreement summary and selectively hydrated eight-section checklist; the checklist posts to `/api/agreement/checklist`.
- `/website-scanner` — Browser-based website markup diagnostics and HTML, CSS, and JavaScript minification.
- `/genz` — Overview of Rdelab's Gen-Z community, wellness, and AI companion experience.

The scanner fetches URLs directly from the visitor's browser using CORS and omits credentials. It does not expose a server-side URL proxy or API endpoint. When cross-origin access is blocked, visitors can paste HTML for local inspection. Pasted code is processed in the browser and is not submitted to Rdelab.
