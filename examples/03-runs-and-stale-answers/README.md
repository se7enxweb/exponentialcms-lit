# 03: Runs and stale answers

**Shows:** `autoRun: false`, `run(variables)` and its result, `run()` with the last variables, `abort()`, and the guard
that drops a late answer to a replaced run.

```bash
npm run build && npm run examples -- 03
```

The example uses a fetch that ignores aborts, so the old request really answers late: the state stays right anyway,
because only the latest run may write `value`. `run()` never rejects: it resolves with `undefined` when the run failed
or was replaced. See [docs/query-controller.md](../../docs/query-controller.md).
