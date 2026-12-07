# FAQ

**What this is.** Short answers about `@exponentialcms/lit`. **When to use it.** Before opening an issue.

Quick example: *can I use it without TypeScript?* Yes:

```js
import { createClient } from '@exponentialcms/client';
import { setDefaultClient } from '@exponentialcms/lit';
setDefaultClient(createClient({ url: 'https://www.example.com' }));
```

**Does it work with plain web components, without LitElement?** The controller works with any object that has
`addController()` and `requestUpdate()`. The templates need Lit's renderer.

**Does it cache?** No. See [caching.md](caching.md).

**Why does `value` keep the old data while loading?** So the element does not flash empty. Check `pending`.

**Why is my error never `ExponentialAbortError`?** Aborted runs are replaced runs; their failures are dropped.

**Can I use decorators (`@property`, `@customElement`)?** Yes; the controller is unaffected. The documents use
`static properties` so the examples run without a decorator setup.

**Does it work with Lit SSR?** The templates do; the controller does not run on the server. See
[rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md).

**Can I use `@lit/context` instead of the default client?** Yes: provide a client through context and pass it as
`options.client`.

**How do I show drafts?** Render previews on a server with a preview token (`preview(token:)`), never in a cached page.

**Which Lit versions?** Lit 3.

**Which Exponential versions?** 6.0 and later, with the GraphQL API on.

**License?** MIT, GNU LGPL v2.1 or later, or GNU GPL v2.0 or later, at your choice (see [LICENSING.md](../LICENSING.md)).
