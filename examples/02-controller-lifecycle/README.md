# 02: The controller's life with its element

**Shows:** `hostConnected()` and `hostDisconnected()` as Lit calls them, the abort on disconnect, and the run on every
reconnect with `autoRun: true` (the default).

```bash
npm run build && npm run examples -- 02
```

| Event | What the controller does |
|---|---|
| connect | runs with the last variables (`autoRun: true`) |
| disconnect while a request is on its way | aborts it; `pending` becomes `false`; no answer is stored |
| reconnect | runs again |

With `autoRun: false`, a reconnect runs again only when a disconnect cut a run off; see example 03 and
[docs/query-controller.md](../../docs/query-controller.md).
