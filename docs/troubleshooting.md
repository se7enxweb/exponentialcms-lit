# Troubleshooting

**What this is.** Symptoms, causes and fixes for Lit elements that use `@exponentialcms/lit`. **When to use it.**
Something does not load, loads wrong, or renders oddly.

Quick example, the first thing to check: what is in the controller.

```ts
import type { ExponentialQueryController } from '@exponentialcms/lit';

declare const q: ExponentialQueryController;
console.log({ pending: q.pending, value: q.value, error: q.error, cacheTags: q.cacheTags });
```

## Nothing loads

| Symptom | Cause | Fix |
|---|---|---|
| `error`: "No Exponential client" | `setDefaultClient()` ran after the element connected, or not at all | call it in the entry module before `customElements.define()`, or pass `client` |
| `pending` stays `false`, `value` `undefined` | `autoRun: false` and `run()` was never called | call `run()` in `willUpdate()` |
| the query runs without variables | `autoRun: true` without `variables` runs with `undefined` | give `variables`, or use `autoRun: false` |
| a CORS error in the console | the site does not allow your origin | `AllowedOrigins[]` in the site's `rest.ini` |
| `ExponentialInvalidResponseError` | the URL does not reach `/api/graphql` | check the client's `url` |

## Wrong or missing data

| Symptom | Cause | Fix |
|---|---|---|
| `value.node` is `null` | not readable anonymously, wrong alias, other siteaccess | check in the site's GraphQL playground as anonymous |
| an old item shows briefly after a change | `value` keeps the last data while the next run loads | show `pending` (dim or spinner) |
| data never refreshes | nothing calls `run()` | run on property changes, events or visibility |
| `cacheTags` empty in the browser | the site does not expose the header | `ExposedHeaders[]` with `X-Exponential-Cache-Tags` |
| too many requests | `autoRun: true` and elements that move in the DOM | `autoRun: false` |

## Rendering

| Symptom | Cause | Fix |
|---|---|---|
| the element fails to render, `XmlParseError` | malformed rich text | parse in a `try` ([templates.md](templates.md)) |
| no image | the alias was not asked for, or its URL is unsafe | add it to `variations(aliases: [...])` |
| image without `srcset` | srcset aliases missing or without width | ask for `width` in `variations` |
| links point to the CMS | no `resolveLink` | map `nodeId` to your routes |
| embeds missing | no `renderEmbed` | supply one (escape its values) |
| styles do not apply to the rich text | shadow DOM | style from the element's `static styles` |

## Build and modules

| Symptom | Cause | Fix |
|---|---|---|
| `require()` of the package fails with ERR_REQUIRE_ESM | Node older than 20.19 | Node 20.19+ / 22.12+, or `import` |
| two copies of Lit | the package and the app resolved different `lit` versions | `lit` is a peer: install one, dedupe |
| type errors on `value` | no type parameters | `new ExponentialQueryController<Data, Variables>(...)` or a `gql` document |

## Getting help

Give the package versions (`lit`, client, richtext, this package), the browser, the `kind`/`status`/`requestId` of the
error, and the query. The site's administrators find the request by `requestId`.
