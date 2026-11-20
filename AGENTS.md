## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

## Required Rdelab implementation standard

Before adding or changing pages, components, or APIs, follow the mandatory shared-layout, SEO, Cloudflare cache/security, request-timeout, error/loading/empty-state, brand, accessibility, and asset rules in `BLUEPRINT.md`. Reuse the shared layouts and bespoke SVG logo; keep public caching separate from private/no-store responses, preserve reduced-motion support, avoid placeholder/broken imagery, and do not reintroduce prohibited legacy branding.

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
