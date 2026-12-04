# Examples

**What this is.** Runnable programs that cover every export of `@exponentialcms/lit`. Each runs in Node against the mock
site in [`_mock/site.ts`](_mock/site.ts), with a plain host ([`_mock/host.ts`](_mock/host.ts)) in place of a Lit
element, asserts what it does, and runs in CI. **When to use it.** Copy the one closest to your need; in an app, the
host is your element (`this`).

Quick example:

```bash
npm ci && npm run build && npm run examples
```

| # | Example | Shows |
|---|---|---|
| 01 | [quickstart](01-quickstart/) | `setDefaultClient`, the controller, `richText` |
| 02 | [controller-lifecycle](02-controller-lifecycle/) | connect, disconnect, reconnect |
| 03 | [runs-and-stale-answers](03-runs-and-stale-answers/) | `run`, `abort`, `autoRun: false`, dropped late answers |
| 04 | [errors](04-errors/) | `error`, kept `value`, `allowPartial`, no client |
| 05 | [clients-and-options](05-clients-and-options/) | `setDefaultClient`, `getDefaultClient`, `client`, `requestOptions` |
| 06 | [rich-text](06-rich-text/) | `richText` with links, embeds, headings, trees, empty and broken input |
| 07 | [images](07-images/) | `expImage`, `ExpImageOptions`, `nothing` |
| 08 | [hosts-and-types](08-hosts-and-types/) | `ReactiveControllerHostLike`, `ReactiveControllerLike`, `QueryClient`, the option types |

Templates are checked by their `TemplateResult` values rather than rendered, so no DOM is needed. Render them in a
browser (or with `@lit-labs/ssr`) in an app.
