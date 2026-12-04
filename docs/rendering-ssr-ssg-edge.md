# SSR, SSG and the edge

**What this is.** Where `@exponentialcms/lit` runs: the controller in the browser, the templates also on a server with
Lit SSR, and how to combine that with static builds, edge workers and CDN tagging. **When to use it.** Pages with
Exponential content should render before JavaScript runs, or be cached.

Quick example, load on the server, render with the templates, hand the data to the element:

```ts
import { html } from 'lit';
import { richText } from '@exponentialcms/lit';

const { data, cacheTags } = await client.execute<{ node: { name: string; body: { xml: string } } | null }>(
  '{ node(urlAlias: "about") { name ... on ng_article { body { xml } } } }',
);
const page = html`<h1>${data.node?.name}</h1>${richText(data.node?.body.xml)}`;
// render `page` with @lit-labs/ssr, and send Cache-Tag: cacheTags.join(',')
```

## What runs where

| Part | Browser | Lit SSR (server) | Static build |
|---|---|---|---|
| `ExponentialQueryController` | yes | **no**: SSR does not connect elements, so `hostConnected()` never runs | no |
| `richText()` | yes | yes (`unsafeHTML` renders on the server) | yes |
| `expImage()` | yes | yes | yes |
| `setDefaultClient()` | yes | module state: one per server process, shared by every request | yes |

## Client-only rendering (the default)

Elements load their data after they connect. Simple and cache-friendly for the HTML, but the content appears after
JavaScript and an API round trip, and search engines that do not run JavaScript see no content. Fine for dashboards,
widgets and pages behind sign-in.

## Server rendering with Lit SSR

1. On the server, load the data with the client yourself (`client.execute()`), with the request's signal.
2. Render elements with the data as properties, using `richText()` and `expImage()` in their `render()`.
3. In the browser, the element hydrates with the same properties; skip the controller's first run when the data is
   already there (`autoRun: false`, then `run()` only when a property changes after hydration).

```ts
import { LitElement, html, type PropertyValues } from 'lit';
import { ExponentialQueryController, richText } from '@exponentialcms/lit';

interface Body { node: { body: { xml: string } } | null }

class ExpArticleBody extends LitElement {
  static override properties = { alias: { type: String }, data: { attribute: false } };
  declare alias: string;
  declare data: Body | undefined;
  private query = new ExponentialQueryController<Body, { alias: string }>(this, {
    document: 'query ($alias: String) { node(urlAlias: $alias) { ... on ng_article { body { xml } } } }',
    autoRun: false,
  });
  override willUpdate(changed: PropertyValues<this>) {
    // the server's data first; a later change of alias loads in the browser
    if (changed.has('alias') && changed.get('alias') !== undefined) void this.query.run({ alias: this.alias });
  }
  override render() {
    const body = (this.query.value ?? this.data)?.node?.body.xml;
    return html`${richText(body)}`;
  }
}
customElements.define('exp-article-body', ExpArticleBody);
```

On the server, keep a client per siteaccess in module scope; never call `setDefaultClient()` with per-visitor
credentials there, since it is shared by every request.

## Static site generation

Load all data at build time with the client (cursors to walk lists), render with Lit SSR or your static generator, and
rebuild when Exponential sends a webhook. Elements with `autoRun: false` and server-provided data never ask the API in
the browser. A build may use an API key; the browser never sees it.

## Edge workers

The templates and the client run in Cloudflare Workers, Vercel and Netlify edge functions and Deno Deploy (standard
Web APIs only). Lit SSR at the edge needs its own setup; `@exponentialcms/edge` caches API answers there.

## Caching server-rendered pages

Tag each page with the `cacheTags` of every query that filled it:

```ts
import { cdnCacheTagHeaders } from '@exponentialcms/client';

declare const results: { cacheTags: string[] }[]; // every execute() of this page
const headers = new Headers({
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'public, s-maxage=300',
  ...cdnCacheTagHeaders(results.flatMap((r) => r.cacheTags), 'cloudflare'),
});
```

`cdnCacheTagHeaders()` throws `CacheTagOverflowError` when the tags do not fit one header: send such a page with a short
lifetime. A current client also has `applyCacheTags()`, which merges per query and refuses to tag private answers.
Purge by webhook with `createWebhookReceiver()` of the client. A page rendered with a preview token is private:
`makePrivate(headers)`, never tagged.
