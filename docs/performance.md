# Performance

**What this is.** What a Lit element with Exponential content costs, and how to keep it fast: requests, renders,
parsing, images, bundle size. **When to use it.** Pages with many elements, slow first content, or rate limits.

Quick example, one query for a list instead of one per item:

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

// one request for the whole list; pass each item to a child element as a property
const list = new ExponentialQueryController<{ children: { nodes: { name: string; url: string | null }[] } }>(host, {
  client,
  document: '{ children(parentId: 2, limit: 20) { nodes { name url } } }',
});
```

## Requests

| Cost | Cause | Remedy |
|---|---|---|
| one request per element | each element has its own controller | query in the parent, pass data down |
| a request per move in the DOM | `autoRun: true` runs on every reconnect | `autoRun: false` and `run()` on property changes |
| identical requests at once | no de-duplication | a sharing `fetch` wrapper (see [caching.md](caching.md)) |
| an anonymous rate limit (120 a minute per address) | many visitors behind one address, or chatty elements | fewer requests; a public read key |
| uncached server work (about 50 ms an ad-hoc query) | text queries are never cached on the server | persisted queries via the client |

The controller itself costs nothing measurable: no parsing, no caching, one `AbortController` per run.

## Renders

Each run asks the host to render twice (when it starts and when it ends), plus once for `abort()` of a pending run.
Lit batches updates, so a render already scheduled is not repeated.

## Rich text

`richText(xml)` parses the XML on every call. An element that re-renders often (animations, inputs) should parse once:

```ts
import { parseRichText, type RichTextDocument } from '@exponentialcms/richtext';
import { richText } from '@exponentialcms/lit';

let tree: RichTextDocument | undefined;
let treeFor: string | undefined;
function body(xml: string) {
  if (xml !== treeFor) {
    tree = parseRichText(xml);
    treeFor = xml;
  }
  return richText(tree);
}
```

Parsing and rendering a typical article takes well under a millisecond; a very long one (80 KB) about 10 ms.

## Images

- `loading="lazy"` is the default; pass `loading: 'eager'` only for the first visible image.
- Give `srcSetAliases` and a `sizes` that matches the layout, so the browser picks the smallest fitting alias.
- Ask the query only for the aliases you use.

## Bundle size

The package is a few hundred lines and tree-shakable (`sideEffects: false`): an element that uses only the controller
does not pull in the rich text renderer. `@exponentialcms/richtext` and the client are your app's own dependencies,
shared by every element.
