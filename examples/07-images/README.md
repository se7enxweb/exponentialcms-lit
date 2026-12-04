# 07: Images

**Shows:** `expImage()` and `ExpImageOptions`: `srcSetAliases`, `sizes`, `alt` fallback, `loading`; and the cases that
render `nothing`.

```bash
npm run build && npm run examples -- 07
```

Ask the query for the aliases you use:

```graphql
image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
```

See [docs/templates.md](../../docs/templates.md#expimage).
