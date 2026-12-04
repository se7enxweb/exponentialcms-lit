# Caching

**What this is.** What `@exponentialcms/lit` caches (nothing), what `cacheTags` is for, and how to cache answers of
elements in the browser, on the server and in a CDN. **When to use it.** Many elements ask the same thing, or pages
with elements should be served from a cache.

Quick example, the tags of an element's answer:

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

const q = new ExponentialQueryController(host, { client, document: '{ node(urlAlias: "about") { name } }' });
// after the answer: q.cacheTags -> ['ez-all', 'c58', 'ct1', 's1', 'l60', 'pl2', 'p2', 'p60']
```

## In the browser

The controller keeps the last answer of its own element (`value`) and nothing else. Two elements with the same query
send two requests. Options, simplest first:

| Need | Do |
|---|---|
| a parent and its children show the same data | query once in the parent, pass the data down as properties (or `@lit/context`) |
| many identical requests at the same moment | a `fetch` wrapper that shares in-flight requests, passed to `createClient({ fetch })` |
| answers that survive navigation | a small in-memory cache around `execute()`, keyed by document and variables, purged by `cacheTags` |
| the cheapest possible reads | persisted queries through the client's `persisted()` (see below) |

A shared-request fetch wrapper:

```ts
import { createClient, type FetchLike } from '@exponentialcms/client';
import { setDefaultClient } from '@exponentialcms/lit';

const inFlight = new Map<string, Promise<Response>>();
const sharing: FetchLike = (input, init) => {
  const key = init.method === 'GET' ? input : `${input} ${String(init.body)}`;
  const pending = inFlight.get(key) ?? fetch(input, init).finally(() => inFlight.delete(key));
  inFlight.set(key, pending);
  return pending.then((response) => response.clone());
};
setDefaultClient(createClient({ url: 'https://www.example.com', fetch: sharing }));
```

(Shared requests share one abort signal: the first element's. Use it for public reads only.)

## On the server's side

Exponential's response cache keeps answers of **persisted queries**: an anonymous `GET` of one is answered in about a
millisecond. The controller sends `document` as text through `execute()`, which the server never caches. To use
persisted queries from an element, write a small controller that calls `client.persisted(id, variables)`, or load the
data outside the element.

## CDNs and pages

Elements fetch in the browser, so a CDN in front of your pages caches the HTML **without** the content of the
elements: there is nothing to tag. When pages are rendered on the server (Lit SSR, or any server that fills the
elements' properties), tag the page with the `cacheTags` of every query it ran and purge by webhook; see
[rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) and the client's caching guide.

## What `cacheTags` is for

`cacheTags` holds the purge tags of the latest answer (`c<object>`, `l<node>`, `pl<parent>` ...). Use it to:

- store the answer in a cache of your own under those tags;
- purge that cache when an event names one of them (`tagsForEvent()` of `@exponentialcms/client`, from a
  subscription or a server-sent message of your own);
- see in devtools which content an element shows.

In a browser the tags are only there when the site exposes `X-Exponential-Cache-Tags` (CORS `ExposedHeaders[]`).
