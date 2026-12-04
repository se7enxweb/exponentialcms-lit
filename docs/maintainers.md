# Maintainer guide

**What this is.** How `@exponentialcms/lit` is built, tested, documented and released: architecture, build, CI, how to
add a template, an option or a field, how to follow schema changes, and the release checklist. **When to use it.**
Before your first pull request and before every release.

Quick example, the full local check that CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
src/
  index.ts        the public API, nothing else
  controller.ts   ExponentialQueryController, setDefaultClient/getDefaultClient, the structural host types
  templates.ts    richText() and expImage()
test/             node:test unit tests with a hand-resolved client and a plain host
examples/         runnable examples; _mock/ is the mock site
scripts/          build, CommonJS check, docs and examples tooling
docs/             these pages; api-reference.md is generated
```

Design rules:

- **Peers, not dependencies.** `lit`, the client and richtext are peers so an app has one copy of each.
- **Structural host.** The controller depends on `{ addController, requestUpdate }`, not on Lit's classes, so it
  works with any host and in tests without a DOM.
- **The latest run wins.** A sequence number guards every write to the state; aborts are only an optimisation.
- **HTML only from `toHtml()`.** `unsafeHTML` is used in exactly one place, on output that escapes everything.
- **Values as attributes.** Templates bind values; they never build HTML strings.

## Build

| Script | Does |
|---|---|
| `npm run build` | ESM and CommonJS builds into `dist/` |
| `npm run check:cjs` | requires the CommonJS build in Node (needs Node 20.19+, since Lit is ES modules only) |
| `npm test` | compiles `test/` and runs it with `node --test` |
| `npm run docs:api` | regenerates `docs/api-reference.md` from TSDoc |
| `npm run docs:check` | fails on a stale API reference, an export without an example or an unclosed example fence; type-checks every TypeScript block of the README, the docs and the example READMEs against the built package |
| `npm run examples` | compiles and runs every example against the mock site |

On a shared host, run builds niced, one at a time.

## CI

`.github/workflows/ci.yml` runs on Node 20, 22 and 24: lint, typecheck, test, build, check:cjs, docs:check, examples,
pack. `live.yml` runs a daily smoke test against a live Exponential site; it belongs to the SDK's release process.

## Documentation rules

- Every export has a TSDoc summary and a ` ```ts ` `@example`; avoid a bare `@` inside examples (it starts a TSDoc
  tag): write decorators in prose or use `static properties`.
- Never edit `docs/api-reference.md` by hand.
- TypeScript blocks may use the ambient names of `scripts/doc-globals.d.ts` (`client`, `host`, `request`, `Article`).
- Every page opens with **What this is / When to use it** and a quick example.
- The top of the README (title, badges, intro, status, quick start) is maintained with the other SDK packages.

## Adding things

### A controller option

1. Add it to `ExponentialQueryControllerOptions` with TSDoc stating its default.
2. Keep the default behaviour unchanged (a minor release).
3. Test it with the plain host and the manual client in `test/lit.test.ts`.
4. Add it to [configuration.md](configuration.md) and [query-controller.md](query-controller.md), and to an example.

### A template (for another field type)

1. Add a function to `src/templates.ts` that returns a `TemplateResult` or `nothing`, binding values as attributes.
2. Reuse the client's or richtext's helpers for checks (safe URLs, escaping); do not write new ones here.
3. Export it, document it (TSDoc, [templates.md](templates.md), [configuration.md](configuration.md)), test the
   values it binds, and add an example.

### A new datatype or field

Nothing here depends on the schema: a new datatype needs a template only if it has a visual form. Its value types
belong in `@exponentialcms/datatypes`, generated types in `@exponentialcms/codegen`.

## Following schema and dependency changes

- Rich text output changes come from `@exponentialcms/richtext`; update the dev dependency pin and run the tests.
- Image attribute rules come from `imageAttributes()` of the client; when the client tightens them, update the pin
  and the tables in [templates.md](templates.md).
- The `live.yml` job catches server-side changes the mock cannot.

## Release checklist

A published version is permanent: never changed, replaced or withdrawn; a mistake is fixed by the next version.

1. Choose the version by [upgrading.md](upgrading.md); check existing tags (`git tag -l 'v*' --sort=version:refname`)
   and npm versions first.
2. Update `version` and the `CHANGELOG.md` heading in one commit.
3. Full check on a clean checkout; CI green on `main`.
4. `npm pack` and inspect: `dist/`, `src/`, `docs/`, README, LICENSE, CHANGELOG; no build output.
5. A maintainer tags `v<version>`, publishes, and writes the GitHub release.
6. Never move or re-create a tag; never re-publish a version.
