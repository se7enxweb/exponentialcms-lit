# 01: Quick start

**Shows:** `setDefaultClient()`, `new ExponentialQueryController(host, { document, variables })`, running on connect,
`value`, `pending`, `cacheTags`, and `richText()`.

```bash
npm run build && npm run examples -- 01
```

In an app, `host` is the element itself (`new ExponentialQueryController(this, ...)` in a `LitElement`), and the
template goes into `render()`:

```ts
import { html } from 'lit';
import { richText } from '@exponentialcms/lit';

declare const node: Article;
const view = html`<h1>${node.name}</h1>${richText(node.body.xml)}`;
```

The example inspects the `TemplateResult` instead of rendering it, so it runs in Node without a DOM.
