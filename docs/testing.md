# Testing with the mock

**What this is.** How to test elements and controllers that use `@exponentialcms/lit` without a site and without a
browser: a stand-in client or a mock site, a plain host object, and template inspection. **When to use it.** Unit
tests and CI.

Quick example, a controller tested in Node with a hand-written host:

```ts
import assert from 'node:assert/strict';
import { ExponentialQueryController, type ReactiveControllerLike } from '@exponentialcms/lit';

const controllers: ReactiveControllerLike[] = [];
let renders = 0;
const testHost = { addController: (c: ReactiveControllerLike) => void controllers.push(c), requestUpdate: () => void renders++ };
const q = new ExponentialQueryController<{ siteaccess: { name: string } }>(testHost, { client, document: '{ siteaccess { name } }' });
controllers.forEach((c) => c.hostConnected?.());
await q.run();
assert.equal(typeof q.value?.siteaccess.name, 'string');
assert.ok(renders >= 2);
```

## Three levels

| Level | Needs | Tests |
|---|---|---|
| controller with a plain host | Node only | runs, aborts, stale answers, reconnects, errors |
| templates | Node only | what `richText()` and `expImage()` put into the template |
| real elements | a DOM (a browser runner, or happy-dom/jsdom) | rendering, events, attributes |

## A client for tests

The controller needs only `execute()`. Use the mock site of the examples (`examples/_mock/site.ts`) with a real
client:

```ts
import { createClient } from '@exponentialcms/client';
import { mockSite } from '../examples/_mock/site.js';

const site = mockSite({ operations: { Node: (r) => ({ data: { node: { name: `Node ${String(r.variables?.['id'])}` } }, cacheTags: ['c1'] }) } });
const testClient = createClient({ url: 'https://test.invalid', fetch: site.fetch, retry: false });
```

Or a stand-in that you resolve by hand, to control timing (how the package's own tests check stale answers):

```ts
import type { ClientResult } from '@exponentialcms/client';
import type { QueryClient } from '@exponentialcms/lit';

const pending: ((data: unknown) => void)[] = [];
const manual = {
  execute: () => new Promise<ClientResult<unknown>>((resolve) => pending.push((data) => resolve({ data, cacheTags: [] } as unknown as ClientResult<unknown>))),
} as unknown as QueryClient;
```

## Inspecting templates without a DOM

A `TemplateResult` holds its `strings` and `values`:

```ts
import assert from 'node:assert/strict';
import { nothing, type TemplateResult } from 'lit';
import { expImage, richText } from '@exponentialcms/lit';

const img = expImage({ alt: 'Cat', variations: [{ alias: 'a', url: '/a.jpg', width: 10, height: 10 }] }, 'a') as TemplateResult;
assert.equal(img.values[0], '/a.jpg');
assert.equal(expImage(null, 'a'), nothing);

const body = richText('<section><paragraph>Hi</paragraph></section>');
const directive = body.values[0] as { values: unknown[] };
assert.equal(directive.values[0], '<p>Hi</p>');
```

The value order of `expImage()` is `src, alt, width, height, srcset, sizes, loading`.

## Real elements

Lit elements need `customElements` and a DOM. In a browser test runner (Web Test Runner, Playwright component tests)
they work as in production. In Node, register happy-dom's or jsdom's globals before importing Lit. Set the default
client in a `beforeEach`, and clear it afterwards (`setDefaultClient(undefined)`): it is module state shared by tests.

## What the examples check

The examples of this repository run in CI with a plain host and the mock site; see
[../examples/README.md](../examples/README.md).
