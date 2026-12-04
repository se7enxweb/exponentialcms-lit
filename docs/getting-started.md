# Getting started

**What this is.** A guided first hour with `@exponentialcms/lit`: from an empty project to a Lit element that loads
an article from Exponential, renders its rich text and image, follows a property, and handles errors. **When to use
it.** You know a little Lit and want content from an Exponential site in a web component. Stop after any step once you
have what you need.

Quick example, the whole idea:

```ts
import { LitElement, html } from 'lit';
import { createClient } from '@exponentialcms/client';
import { ExponentialQueryController, setDefaultClient } from '@exponentialcms/lit';

setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));

class SiteName extends LitElement {
  private query = new ExponentialQueryController<{ siteaccess: { name: string } }>(this, { document: '{ siteaccess { name } }' });
  override render() {
    return html`<p>${this.query.value?.siteaccess.name ?? 'Loading'}</p>`;
  }
}
customElements.define('site-name', SiteName);
```

## Before you start

| You need | Why |
|---|---|
| Lit 3 | the controller and templates are for Lit 3 |
| Node.js 20.19 or later for your build tools | the CommonJS build `require()`s Lit, which is ES modules only |
| an Exponential 6 site with the GraphQL API on | the controller asks `/api/graphql` |
| CORS on the site for your page's origin, with the headers exposed | your elements run in the browser, on another origin |

No site yet? The [examples](../examples/README.md) run against a mock site; see [testing.md](testing.md).

## Step 1: install

```bash
npm install lit @exponentialcms/client @exponentialcms/richtext @exponentialcms/lit
```

`@exponentialcms/client` and `@exponentialcms/richtext` are peer dependencies: your project decides their versions.
Other package managers: [installation.md](installation.md).

## Step 2: set the client once

```ts
import { createClient } from '@exponentialcms/client';
import { setDefaultClient } from '@exponentialcms/lit';

setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));
```

Do it in your entry module, before the first element connects. The client is anonymous: it reads what the role
*Anonymous* may read. **Never put an API key into browser code.**

## Step 3: a query in an element

```ts
import { LitElement, html } from 'lit';
import { ExponentialQueryController } from '@exponentialcms/lit';

interface LatestData {
  children: { nodes: { name: string; url: string | null }[] };
}

class LatestNews extends LitElement {
  private latest = new ExponentialQueryController<LatestData, { parent: number }>(this, {
    document: 'query ($parent: Int!) { children(parentId: $parent, sortField: PUBLISHED, sortOrder: DESC, limit: 5) { nodes { name url } } }',
    variables: { parent: 2 },
  });

  override render() {
    if (this.latest.error) return html`<p>Could not load the news.</p>`;
    if (!this.latest.value) return html`<p>Loading</p>`;
    return html`<ul>${this.latest.value.children.nodes.map((n) => html`<li><a href=${n.url ?? '#'}>${n.name}</a></li>`)}</ul>`;
  }
}
customElements.define('latest-news', LatestNews);
```

What happens:

1. The controller adds itself to the element (`addController`).
2. When the element enters the page, it runs the query with `variables`.
3. `pending` becomes `true`, and the element renders.
4. The answer arrives: `value` and `cacheTags` are set, `pending` is `false`, and the element renders again.
5. If the element leaves the page first, the request is aborted; when it comes back, the query runs again.

## Step 4: follow a property

Most elements take an id or an alias as an attribute. Run the query when it changes, with `autoRun: false`:

```ts
import { LitElement, html, type PropertyValues } from 'lit';
import { ExponentialQueryController } from '@exponentialcms/lit';

class ArticleTitle extends LitElement {
  static override properties = { alias: { type: String } };
  declare alias: string;
  private article = new ExponentialQueryController<{ node: { name: string } | null }, { alias: string }>(this, {
    document: 'query ($alias: String) { node(urlAlias: $alias) { name } }',
    autoRun: false,
  });

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('alias')) void this.article.run({ alias: this.alias });
  }

  override render() {
    return html`<h1>${this.article.value?.node?.name ?? ''}</h1>`;
  }
}
customElements.define('article-title', ArticleTitle);
```

When `alias` changes while a request is on its way, the old request is aborted and its answer, should it still come,
is dropped. The element never shows the title of the previous alias after the new one.

## Step 5: rich text and an image

```ts
import { html } from 'lit';
import type { ImageValueLike } from '@exponentialcms/client';
import { expImage, richText } from '@exponentialcms/lit';

declare const node: { name: string; body: { xml: string }; image: ImageValueLike | null };

const view = html`
  <h1>${node.name}</h1>
  ${expImage(node.image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' })}
  ${richText(node.body.xml, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined), headingOffset: 1 })}
`;
```

Ask the query for what the templates need:

```graphql
query ($id: Int) {
  node(id: $id) {
    name
    ... on ng_article {
      body { xml }
      image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
    }
  }
}
```

## Step 6: handle errors and loading

| State | `pending` | `value` | `error` |
|---|---|---|---|
| before the first run | `false` | `undefined` | `undefined` |
| first run on its way | `true` | `undefined` | `undefined` |
| answered | `false` | the data | `undefined` |
| next run on its way | `true` | the previous data | `undefined` |
| failed | `false` | the previous data (if any) | the error |

`error` is whatever the client threw: an `ExponentialError` with a `kind` (see
[errors-and-retries.md](errors-and-retries.md)).

## Where next

| You want to | Read |
|---|---|
| every option | [configuration.md](configuration.md) |
| how the controller behaves in every case | [query-controller.md](query-controller.md) |
| rich text and images in depth | [templates.md](templates.md) |
| server rendering, static pages, CDNs | [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [caching.md](caching.md) |
| tests | [testing.md](testing.md) |
| every export | [api-reference.md](api-reference.md) |
