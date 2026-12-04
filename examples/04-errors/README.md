# 04: Errors

**Shows:** `error` for a GraphQL error (with its codes), an HTTP failure and a missing client; `value` keeping the last
good data; a new run clearing `error`; `null` data for content that is not there; `requestOptions.allowPartial`.

```bash
npm run build && npm run examples -- 04
```

| `error` | Show |
|---|---|
| `ExponentialGraphQLError` with `FORBIDDEN` | sign in |
| `ExponentialHttpError`, network, timeout | unavailable, with a retry button (`run()`) |
| `Error('No Exponential client ...')` | a setup bug |

See [docs/errors-and-retries.md](../../docs/errors-and-retries.md).
