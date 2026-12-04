# The query controller (deep dive)

**What this is.** Exactly how `ExponentialQueryController` behaves: its life with the element, runs, aborts, stale
answers, reconnects, errors, and the patterns that follow from that. **When to use it.** When an element shows the
wrong data, loads too often or too rarely, or you write tests for it.

Quick example:

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

const q = new ExponentialQueryController<{ node: { name: string } | null }, { id: number }>(host, {
  client,
  document: 'query ($id: Int) { node(id: $id) { name } }',
  variables: { id: 2 },
});
// host connects -> run({ id: 2 }); q.pending === true
const data = await q.run({ id: 3 }); // aborts the first run; resolves with the data of { id: 3 }
```

## The life of a controller

```text
new ExponentialQueryController(host, options)
   └─ host.addController(this)
host connects ──> hostConnected()
   ├─ autoRun !== false ──────────────> run(last variables)
   └─ autoRun === false
        ├─ a run was cut off before ──> run(last variables)
        └─ otherwise ─────────────────> nothing
host disconnects ──> hostDisconnected()
   └─ remembers whether a run was on its way, then abort()
```

## A run, step by step

`run(variables = last variables)`:

1. Remembers `variables` as the last variables.
2. Aborts the request of the run before (its `AbortController`).
3. Starts a new `AbortController` and a new sequence number.
4. Sets `pending = true`, `error = undefined`, and asks the host to render.
5. Picks the client: `options.client`, else the default client. Without one, the run fails with
   `Error('No Exponential client: pass options.client or call setDefaultClient(client)')`.
6. Calls `client.execute(document, variables, { ...requestOptions, signal })`.
7. On the answer, **if this run is still the latest**: sets `value` and `cacheTags`, and resolves with the data.
   Otherwise resolves with `undefined` and changes nothing.
8. On a failure, if this run is still the latest: sets `error`. Resolves with `undefined`. **`run()` never rejects.**
9. Finally, if this run is still the latest: `pending = false`, and asks the host to render.

A run is "the latest" until another `run()` or an `abort()` starts. That is the whole stale-answer guard: a slow
answer to an old run can never overwrite the answer to a newer one, even when the old request could not be aborted
in time.

## What `value`, `error` and `pending` look like over time

| Event | `pending` | `value` | `error` | `cacheTags` |
|---|---|---|---|---|
| created | `false` | `undefined` | `undefined` | `[]` |
| run 1 starts | `true` | `undefined` | `undefined` | `[]` |
| run 1 answers `A` | `false` | `A` | `undefined` | tags of `A` |
| run 2 starts | `true` | `A` | `undefined` | tags of `A` |
| run 2 fails | `false` | `A` | the error | tags of `A` |
| run 3 starts | `true` | `A` | `undefined` | tags of `A` |
| `abort()` | `false` | `A` | `undefined` | tags of `A` |

So `value` is "the last good data", not "the data of the latest run". Show a loading state with
`pending && !value` for the first load, and keep the previous data on screen (perhaps dimmed) for later loads.

## Aborting

- A newer `run()` aborts the request before it.
- `abort()` aborts by hand: `pending` becomes `false` and the host renders; `value` and `error` stay.
- `hostDisconnected()` aborts when the element leaves the page.

The client turns an abort into `ExponentialAbortError`, but the controller never shows it: the aborted run is no
longer the latest, so its failure is dropped. An aborted request stops the client's retries and waits at once.

## Reconnects

Elements leave and re-enter the page when they are moved (a list re-sorted, a slot changed) or when a router keeps
them alive. On reconnect:

| `autoRun` | The run before the disconnect | On reconnect |
|---|---|---|
| `true` (default) | any | runs again with the last variables |
| `false` | was on its way (cut off) | runs again with the last variables |
| `false` | had finished, or there was none | nothing |

With `autoRun: true`, every move of the element in the DOM costs a request. For elements that move often, use
`autoRun: false` and call `run()` yourself.

## Patterns

### Variables from properties

```ts
import { LitElement, html, type PropertyValues } from 'lit';
import { ExponentialQueryController } from '@exponentialcms/lit';

class ExpChildren extends LitElement {
  static override properties = { parent: { type: Number }, page: { type: Number } };
  declare parent: number;
  declare page: number;
  private list = new ExponentialQueryController<{ children: { nodes: { name: string }[] } }, { parent: number; offset: number }>(this, {
    document: 'query ($parent: Int!, $offset: Int) { children(parentId: $parent, limit: 10, offset: $offset) { nodes { name } } }',
    autoRun: false,
  });
  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('parent') || changed.has('page')) void this.list.run({ parent: this.parent, offset: (this.page ?? 0) * 10 });
  }
  override render() {
    return html`${(this.list.value?.children.nodes ?? []).map((n) => html`<p>${n.name}</p>`)}`;
  }
}
customElements.define('exp-children', ExpChildren);
```

Run in `willUpdate()` (before render), not in `updated()` (after render): a run in `updated()` asks for another
render at once.

### Refresh on demand

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

const feed = new ExponentialQueryController(host, { client, document: '{ children(parentId: 2) { nodes { name } } }' });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') void feed.run(); // same variables
});
```

### Several queries in one element

Give each its own controller. They run in parallel and render independently. For one round trip, write one query with
aliases instead.

### Using the result of `run()`

```ts
import { ExponentialQueryController } from '@exponentialcms/lit';

const q = new ExponentialQueryController<{ node: { name: string } | null }, { id: number }>(host, {
  client,
  document: 'query ($id: Int) { node(id: $id) { name } }',
  autoRun: false,
});
const data = await q.run({ id: 2 });
if (data === undefined) {
  // failed (see q.error) or replaced by a newer run
}
```

## Outside Lit

The host type is structural: anything with `addController()` and `requestUpdate()` is a host, so the controller works
with a hand-written host (a test, another framework's adapter):

```ts
import { ExponentialQueryController, type ReactiveControllerLike } from '@exponentialcms/lit';

const controllers: ReactiveControllerLike[] = [];
const plain = { addController: (c: ReactiveControllerLike) => void controllers.push(c), requestUpdate: () => undefined };
const q = new ExponentialQueryController(plain, { client, document: '{ siteaccess { name } }' });
controllers.forEach((c) => c.hostConnected?.());
```

## Limits

- **No caching, no de-duplication.** Two elements with the same query send two requests. Cache in the client layer
  (a `fetch` wrapper) or share one element's data with its children through properties or `@lit/context`.
- **No retries of its own.** The client retries queries (network errors, timeouts, 502/503/504, short rate limits);
  the controller adds nothing.
- **No subscriptions.** For live updates, run `client.subscribe()` in a controller of your own, or call `run()` when
  an event arrives.
- **Not on the server.** Lit SSR does not connect elements, so the controller never runs there; see
  [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md).
