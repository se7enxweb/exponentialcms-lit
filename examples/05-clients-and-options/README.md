# 05: Clients and request options

**Shows:** `setDefaultClient()`, `getDefaultClient()`, `options.client` for one controller (another siteaccess), and
`options.requestOptions` (headers, operation name).

```bash
npm run build && npm run examples -- 05
```

The default client is read at every run, so switching it (a language switch, a sign-in) affects the next run of every
controller without one of its own. Clear it in tests with `setDefaultClient(undefined)`: it is module state.
