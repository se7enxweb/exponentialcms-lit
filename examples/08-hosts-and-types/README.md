# 08: Hosts, clients and types

**Shows:** `ReactiveControllerHostLike` and `ReactiveControllerLike` (a host that is not a `LitElement`),
`QueryClient` (a stand-in with only `execute()`), `ExponentialQueryControllerOptions` and `ExpImageOptions` as types.

```bash
npm run build && npm run examples -- 08
```

The controller depends on shapes, not on Lit's classes: any object with `addController()` and `requestUpdate()` can
host it, and any object with `execute()` can serve it. That is how it is tested without a DOM.
