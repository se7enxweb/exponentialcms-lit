# Documentation of @exponentialcms/lit

**What this is.** The map of every page about `@exponentialcms/lit`, the Lit integration for Exponential: a reactive
query controller and rich text and image templates. **When to use it.** Start here.

Quick example:

```ts
import { createClient } from '@exponentialcms/client';
import { setDefaultClient } from '@exponentialcms/lit';

setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or Lit** | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [examples](../examples/README.md), [glossary.md](glossary.md) |
| **a framework developer** building elements and pages | [query-controller.md](query-controller.md), [templates.md](templates.md), [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [caching.md](caching.md), [testing.md](testing.md) |
| **operations** (deploying, the CMS side) | [authentication.md](authentication.md), [security.md](security.md), [performance.md](performance.md), [troubleshooting.md](troubleshooting.md) |
| **a maintainer** | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md) |

## All pages

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | the first hour, step by step |
| [installation.md](installation.md) | package managers, peers, runtimes, bundlers, TypeScript |
| [configuration.md](configuration.md) | every option, property and method |
| [api-reference.md](api-reference.md) | every export, generated from TSDoc |
| [query-controller.md](query-controller.md) | the controller in depth: runs, aborts, reconnects, patterns, limits |
| [templates.md](templates.md) | `richText()` and `expImage()` in depth |
| [authentication.md](authentication.md) | who elements run as; tokens for visitors |
| [errors-and-retries.md](errors-and-retries.md) | what `error` holds and how to show it |
| [caching.md](caching.md) | browser, server and CDN caching |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | browser, Lit SSR, static builds, edge |
| [i18n.md](i18n.md) | languages and siteaccesses |
| [testing.md](testing.md) | controllers, templates and elements in tests |
| [security.md](security.md) | what is safe and what is your job |
| [performance.md](performance.md) | requests, renders, parsing, images |
| [troubleshooting.md](troubleshooting.md), [faq.md](faq.md) | help |
| [guide.md](guide.md) | a one-page tour |
| [exponential-background.md](exponential-background.md), [glossary.md](glossary.md) | the server and the terms |
| [upgrading.md](upgrading.md), [maintainers.md](maintainers.md) | policy and development |
