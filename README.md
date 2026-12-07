# @exponentialcms/lit

[![CI](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

[Lit](https://lit.dev) integration for the [Exponential CMS](https://github.com/se7enxweb/exponential): a reactive
controller that runs a query for an element, aborts it when the element leaves the page and drops stale answers, and
rich text and image templates. TypeScript, ESM and CommonJS, Node 20.19+, no runtime dependencies.

> Status: 1.0.0, not published yet. Peers: `lit` 3, `@exponentialcms/client`, `@exponentialcms/richtext`.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

```sh
npm install lit @exponentialcms/client @exponentialcms/richtext @exponentialcms/lit
```

## Quick start

```ts
import { LitElement, html } from 'lit';
import { createClient } from '@exponentialcms/client';
import { ExponentialQueryController, expImage, richText, setDefaultClient } from '@exponentialcms/lit';

setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));

const ARTICLE = 'query ($id: Int) { node(id: $id) { name body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } } }';

class ExpArticle extends LitElement {
  static properties = { nodeId: { type: Number, attribute: 'node-id' } };
  declare nodeId: number;
  private article = new ExponentialQueryController<{ node: Article | null }>(this, { document: ARTICLE, autoRun: false });

  willUpdate(changed: Map<string, unknown>) {
    if (changed.has('nodeId')) void this.article.run({ id: this.nodeId });
  }

  render() {
    const node = this.article.value?.node;
    if (this.article.error) return html`<p>Could not load the article.</p>`;
    if (!node) return html`<p>Loading</p>`;
    return html`
      <h1>${node.name}</h1>
      ${expImage(node.image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' })}
      ${richText(node.body.xml, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) })}
    `;
  }
}
customElements.define('exp-article', ExpArticle);
```

## API

| Export | What it does |
|---|---|
| `new ExponentialQueryController(host, { document, variables?, client?, autoRun?, requestOptions? })` | a reactive controller: `value`, `error`, `pending`, `cacheTags`; `run(variables?)` (aborts the run before), `abort()`; runs on connect unless `autoRun: false`, aborts on disconnect; a run cut off by a disconnect runs again on reconnect |
| `setDefaultClient(client)`, `getDefaultClient()` | the client of every controller that is not given one |
| `richText(xmlOrDocument, options?)` | a rich text as a `TemplateResult` (options of `toHtml()`: `resolveLink`, `renderEmbed`, `renderCustom`, `headingOffset`) |
| `expImage(image, alias, options?)` | an `<img>` template of one image alias with width, height and a srcset, or `nothing` |

The host type is structural (`{ addController, requestUpdate }`), so the controller works with `LitElement` and any
other `ReactiveControllerHost`.

## Why `richText()` uses `unsafeHTML`, and why it is safe

Lit has no way to insert a tree of unknown elements other than HTML or building nodes by hand. `richText()` passes the
output of `toHtml()` of `@exponentialcms/richtext` to `unsafeHTML`. That function escapes every text and attribute
value of the document and keeps links with a safe scheme only (`http`, `https`, `mailto`, `tel`, a path or an anchor),
so no markup of the stored XML reaches the page. HTML your own `renderEmbed` or `renderCustom` returns is inserted as
it is: escape what you put in it.

## Security

- `expImage()` binds every value as an attribute (escaped by Lit) and renders `nothing` for a `javascript:` or `data:`
  address.
- Values travel as GraphQL variables, never pasted into the document.
- A stale answer never overwrites a newer one; an element that leaves the page aborts its request.
- Components run in the browser: use an anonymous client or one that signs in as the visitor. An API key in a bundle
  is public.

## Notes

`lit` is published as ES modules only. The CommonJS build of this package loads it with `require()`, which needs a
Node version that can require ES modules: the package needs Node 20.19 or later (`engines`). Bundlers use the ES
module build.

More in [docs/guide.md](docs/guide.md).

## Features

- **A query controller for any element**: runs when the element connects, aborts when it leaves, runs again on
  reconnect; `value`, `error`, `pending`, `cacheTags`; `run(variables)` and `abort()`.
- **No stale answers**: a newer run aborts the one before, and a late answer to a replaced run is dropped.
- **Rich text as a template**: the stored XML of an `ezxmltext` field rendered by `@exponentialcms/richtext`, escaped
  and link-checked, with your link, embed and custom tag renderers.
- **Images**: an `<img>` of an image alias with width, height, a srcset and `sizes`; unsafe addresses render
  `nothing`.
- **Structural types**: any `ReactiveControllerHost` and any client with `execute()`; tests run in Node without a DOM.
- ESM and CommonJS, strict types, no runtime dependencies (Lit, the client and richtext are peers).

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Lit | 3.x | yes (3.3) |
| Node.js (tests, SSR builds) | 20.19+, 22, 24 | yes |
| Browsers | current Chrome, Edge, Firefox, Safari | no |
| Lit SSR | templates yes, controller no (it runs in the browser) | no |
| Exponential | 6.0 and later, GraphQL API on | daily live job |

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md) | the first hour |
| [Installation](docs/installation.md), [Configuration](docs/configuration.md) | setup and every option |
| [Query controller](docs/query-controller.md), [Templates](docs/templates.md) | the two parts in depth |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Authentication](docs/authentication.md), [Errors](docs/errors-and-retries.md), [Caching](docs/caching.md) | |
| [SSR, SSG and the edge](docs/rendering-ssr-ssg-edge.md), [Languages](docs/i18n.md) | |
| [Testing](docs/testing.md), [Security](docs/security.md), [Performance](docs/performance.md) | |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md) | help |
| [Exponential background](docs/exponential-background.md) | the server this talks to |
| [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | policy and development |
| [Examples](examples/README.md) | 8 runnable programs |

## Development

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
