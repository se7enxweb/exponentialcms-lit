# Configuration reference

**What this is.** Every option, property and method of `@exponentialcms/lit`, with its type, default and an example:
the controller's options, its state, the default client, and the options of `richText()` and `expImage()`. **When to
use it.** Whenever you set something and want to know exactly what it does.

Quick example, a controller with every option set:

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

const query = new ExponentialQueryController<{ node: { name: string } | null }, { id: number }>(host, {
  document: 'query Node($id: Int) { node(id: $id) { name } }', // required
  variables: { id: 2 },                                          // the first run's variables
  client,                                                        // default: setDefaultClient()
  autoRun: true,                                                 // run on connect and reconnect
  requestOptions: { operationName: 'Node', headers: { 'X-Front-End': 'lit' } },
});
```

## Controller options (`ExponentialQueryControllerOptions<TData, TVariables>`)

The second argument of `new ExponentialQueryController(host, options)`.

| Option | Type | Default | Description |
|---|---|---|---|
| `document` | `TypedDocument<TData, TVariables> \| string` | (required) | The query. A `gql` document carries the types of its answer and variables. |
| `variables` | `TVariables` | `undefined` | The variables of the first run, and of every run after a reconnect until `run()` is called with others. |
| `client` | `QueryClient` | the default client | Anything with `execute()`, normally an `ExponentialClient`. Without one (and no default client), every run fails with `Error('No Exponential client: ...')` in `error`. |
| `autoRun` | `boolean` | `true` | `true`: run when the host connects and again on every reconnect. `false`: run only when you call `run()`; a run that a disconnect cut off still runs again on reconnect. |
| `requestOptions` | `Omit<RequestOptions, 'signal'>` | `{}` | Passed to every `execute()`: `operationName`, `headers`, `allowPartial`, `method`, `mutation`. The signal is always the controller's own. |

Examples of single options:

```ts
import { gql } from '@exponentialcms/client';
import { ExponentialQueryController } from '@exponentialcms/lit';

// a typed document
const Node = gql<{ node: { name: string } | null }, { id: number }>`query ($id: Int) { node(id: $id) { name } }`;
new ExponentialQueryController(host, { document: Node, variables: { id: 2 } });

// another siteaccess for this element only
new ExponentialQueryController(host, { document: Node, variables: { id: 2 }, client: client.with({ siteaccess: 'ger' }) });

// keep partial data instead of an error
new ExponentialQueryController(host, { document: Node, variables: { id: 2 }, requestOptions: { allowPartial: true } });

// a persisted-query-friendly GET
new ExponentialQueryController(host, { document: Node, variables: { id: 2 }, requestOptions: { method: 'GET' } });
```

## Controller state

Read these in `render()`. Each change asks the host to render.

| Property | Type | Starts as | Description |
|---|---|---|---|
| `value` | `TData \| undefined` | `undefined` | The data of the latest successful answer. Kept while the next run loads and after a failed run. |
| `error` | `unknown` | `undefined` | The error of the latest run; cleared when a run starts. Normally an `ExponentialError`. |
| `pending` | `boolean` | `false` | A request is on its way. |
| `cacheTags` | `string[]` | `[]` | The purge tags of the latest successful answer (`X-Exponential-Cache-Tags`). |

## Controller methods

| Method | Returns | Description |
|---|---|---|
| `run(variables?)` | `Promise<TData \| undefined>` | Runs the query with these variables (default: the last run's). Aborts the run before. Resolves with this run's data, or `undefined` when it failed or a newer run (or `abort()`) replaced it. Never rejects. |
| `abort()` | `void` | Aborts the request on its way and drops its answer. `pending` becomes `false`; `value` and `error` stay. |
| `hostConnected()` | `void` | Called by Lit. Runs (see `autoRun`). |
| `hostDisconnected()` | `void` | Called by Lit. Aborts; remembers whether a run was cut off. |

## The default client

| Function | Description |
|---|---|
| `setDefaultClient(client \| undefined)` | The client of every controller without `options.client`. Read at each run, so setting it later affects later runs. |
| `getDefaultClient()` | The current default client, or `undefined`. |

## `richText(xmlOrDocument, options)`

| Argument / option | Type | Default | Description |
|---|---|---|---|
| `xmlOrDocument` | `string \| RichTextDocument \| null \| undefined` | (required) | The stored XML, a parsed tree, or nothing (renders empty). |
| `options.resolveLink` | `(attributes: LinkAttributes) => string \| null \| undefined` | none | The address of a link (`attributes.nodeId`, `attributes.objectId`, `attributes.href` ...). `undefined`: the stored `href` is used; `null`: the text is rendered without a link. Every address still passes the safe-scheme check. |
| `options.renderEmbed` | `(attributes: EmbedAttributes, inline: boolean) => string \| null \| undefined` | none (embeds render nothing) | HTML for an embedded object. Inserted as it is: escape what you put in it (`escapeHtml()` of `@exponentialcms/richtext`). |
| `options.renderCustom` | `(name, attributes, childrenHtml, inline) => string` | a `div` or `span` with `data-custom="<name>"` | HTML for a custom tag; `childrenHtml` is already rendered and escaped. Inserted as it is. |
| `options.headingOffset` | `number` | `0` | Added to every heading level (`1` turns `h1` into `h2`), at most `h6`. |

All options are those of `toHtml()` of `@exponentialcms/richtext`, which documents them in full.

## `expImage(image, alias, options)` (`ExpImageOptions`)

| Argument / option | Type | Default | Description |
|---|---|---|---|
| `image` | `ImageValueLike \| null \| undefined` | (required) | The `Image` value: `alt` and `variations { alias url width height }`. |
| `alias` | `string` | (required) | The alias for `src`. |
| `options.srcSetAliases` | `string[]` | `[]` | Aliases for the `srcset`, each with its width. |
| `options.sizes` | `string` | none | The `sizes` attribute; written only with a `srcset`. |
| `options.alt` | `string` | `''` | The fallback when the image has no (or an empty) `alt`. |
| `options.loading` | `'lazy' \| 'eager'` | `'lazy'` | The `loading` attribute. |

`decoding="async"` is always set.

## Environment variables

The package reads none. Pass the site address into `createClient()` from your bundler's configuration (for example
`import.meta.env.VITE_EXPONENTIAL_URL`); never pass an API key into browser code.
