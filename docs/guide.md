# Guide: Exponential with Lit

**What this is.** A one-page tour of `@exponentialcms/lit`: setup, queries, rich text, images, server rendering and the
common pitfalls. **When to use it.** For an overview; every topic has its own page in depth (see [README.md](README.md)).

Quick example: `setDefaultClient(createClient({ url }))`, then `new ExponentialQueryController(this, { document,
variables })` in an element, then `richText()` and `expImage()` in `render()`.

## Setup

Set the client once, before the first element connects:

```ts
import { createClient } from '@exponentialcms/client';
import { setDefaultClient } from '@exponentialcms/lit';

setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));
```

A controller that reads another site or siteaccess takes its own client: `{ client: client.with({ siteaccess: 'eng' }) }`.
Elements run in the browser, so the client is anonymous (the default) or signs in as the visitor. Never put an API key
into browser code.

## Queries

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

// inside an element: new ExponentialQueryController(this, ...); here `host` stands for the element
const news = new ExponentialQueryController<{ children: { nodes: { name: string; url: string }[] } }>(host, {
  document: 'query ($parentId: Int!) { children(parentId: $parentId, first: 10) { nodes { name url } } }',
  variables: { parentId: 2 },
});
```

- With `variables` (and `autoRun` not false) the controller runs when the element connects, and again with the last
  variables when it reconnects.
- `run(variables)` sends the query with new variables; the run before is aborted, and its answer is dropped if it
  still arrives. It resolves with the data of this run, or undefined when it failed or was replaced.
- `value` keeps the last data while the next run loads; `pending`, `error` and `cacheTags` describe the latest run.
  Each change asks the host to render (`requestUpdate()`).
- `hostDisconnected` aborts the request on its way; `abort()` does the same by hand. A run cut off by a disconnect
  runs again when the element reconnects, also with `autoRun: false`.

A property of the element as a variable: run in `willUpdate()` when it changed.

```ts
import { LitElement, type PropertyValues } from 'lit';
import { ExponentialQueryController } from '@exponentialcms/lit';

class ExpNode extends LitElement {
  static override properties = { nodeId: { type: Number, attribute: 'node-id' } };
  declare nodeId: number;
  private article = new ExponentialQueryController<{ node: { name: string } | null }, { id: number }>(this, {
    document: 'query ($id: Int) { node(id: $id) { name } }',
    autoRun: false,
  });
  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('nodeId')) void this.article.run({ id: this.nodeId });
  }
}
customElements.define('exp-node', ExpNode);
```

Build documents with `@exponentialcms/query` when selections come from configuration:

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

// q comes from @exponentialcms/query: nodeQuery({ urlAlias: 'news' }, 'name').children({ first: 10 }, 'name url')
declare const q: { document: string; variables: Record<string, unknown> };
new ExponentialQueryController(host, { document: q.document, variables: q.variables });
```

## Rich text

```ts
import { html } from 'lit';
import type { LinkAttributes } from '@exponentialcms/richtext';
import { richText } from '@exponentialcms/lit';

declare const node: Article;
const resolveLink = (l: LinkAttributes) => (l.nodeId ? `/node/${l.nodeId}` : undefined);
html`<article>${richText(node.body.xml, { resolveLink, headingOffset: 1 })}</article>`;
```

`richText()` takes the stored XML or a tree of `parseRichText()`. The output of `toHtml()` is escaped and link-checked,
which is why passing it to `unsafeHTML` is safe (see the README). `renderEmbed(attributes, inline)` returns HTML for
embedded objects; escape what you put in it (`escapeHtml()` of `@exponentialcms/richtext`).

## Images

```ts
import { html } from 'lit';
import { expImage } from '@exponentialcms/lit';

declare const node: Article;
html`${expImage(node.image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '(min-width: 60em) 50vw, 100vw' })}`;
```

Ask for the variations in the query: `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.

## Server rendering and revalidation

The controller is for the browser. With Lit SSR, load the data on the server with the client itself and pass it to the
element as a property; tag the page with `cdnCacheTagHeaders(result.cacheTags, 'cloudflare')` of the client and purge
it with `createWebhookReceiver()` when content changes. A page rendered with a preview token is never tagged and is
sent `Cache-Control: private, no-store`.

## Troubleshooting

- "No Exponential client": call `setDefaultClient()` before the element connects, or pass `client`.
- The element never loads: `autoRun: false` without a `run()`, or no `variables` for a query that needs them.
- CommonJS: `require('@exponentialcms/lit')` needs a Node version that can require ES modules, because `lit` is ESM only.
