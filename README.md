# @exponentialcms/lit

[![CI](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/live.yml)

[Lit](https://lit.dev) integration for the [Exponential CMS](https://github.com/se7enxweb/exponential): a reactive
controller that runs a query for an element, aborts it when the element leaves the page and drops stale answers, and
rich text and image templates. TypeScript, ESM and CommonJS, Node 20.19+, no runtime dependencies.

> Status: 1.0.0, not published yet. Peers: `lit` 3, `@exponentialcms/client`, `@exponentialcms/richtext`.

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

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
