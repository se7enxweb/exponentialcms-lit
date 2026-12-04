# Installation

**What this is.** How to add `@exponentialcms/lit` and its peers to a project with each package manager, and what each
runtime and bundler needs. **When to use it.** Setting up a project, or when an import fails.

Quick example:

```bash
npm install lit @exponentialcms/client @exponentialcms/richtext @exponentialcms/lit
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install lit @exponentialcms/client @exponentialcms/richtext @exponentialcms/lit` |
| pnpm | `pnpm add lit @exponentialcms/client @exponentialcms/richtext @exponentialcms/lit` |
| Yarn | `yarn add lit @exponentialcms/client @exponentialcms/richtext @exponentialcms/lit` |
| Bun | `bun add lit @exponentialcms/client @exponentialcms/richtext @exponentialcms/lit` |
| Deno | `deno add npm:lit npm:@exponentialcms/client npm:@exponentialcms/richtext npm:@exponentialcms/lit` |

## Dependencies

| Package | Kind | Version | Why |
|---|---|---|---|
| `lit` | peer | `^3.0.0` | the controller targets Lit's controller protocol; the templates use `html`, `nothing`, `ifDefined`, `unsafeHTML` |
| `@exponentialcms/client` | peer | `^1.0.0` | `execute()` of the controller; `imageAttributes()` of `expImage()` |
| `@exponentialcms/richtext` | peer | `^1.0.0` | `parseRichText()` and `toHtml()` of `richText()` |

The package itself has no runtime dependencies; it uses the peers you install, so your app has one Lit and one
client.

### Before the first npm release

Until 1.0.0 is on the npm registry, install from GitHub. The package builds itself on install (`prepare` runs
`npm run build`):

```bash
npm install lit github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-richtext github:se7enxweb/exponentialcms-lit
```

Pin commits for reproducible builds (`github:se7enxweb/exponentialcms-lit#<commit>`).

## Runtimes and bundlers

| Where | Tested in CI | Notes |
|---|---|---|
| Node.js 20, 22, 24 (the tests, the examples, SSR builds) | yes | Node 20.19 or later: the CommonJS build `require()`s Lit, which is ES modules only |
| browsers (current Chrome, Edge, Firefox, Safari) | no | standard custom elements and `fetch`; the CORS settings of the site decide which origins may ask |
| Vite, Rollup, esbuild, webpack | no | they use the ES module build; `sideEffects: false` lets them drop unused templates |
| Lit SSR (`@lit-labs/ssr`) | no | the templates render on the server; the controller does not run there (see [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md)) |
| Deno, Bun | no | standard APIs only |

## Module formats

| Import | Resolves to |
|---|---|
| `import { ... } from '@exponentialcms/lit'` | `dist/esm/index.js` with types |
| `require('@exponentialcms/lit')` | `dist/cjs/index.js` with types; needs `require()` of ES modules (Node 20.19+, 22.12+) |

## TypeScript

Lit's own recommendations apply. For the examples in these documents:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "strict": true,
    "useDefineForClassFields": false,
    "experimentalDecorators": true
  }
}
```

`useDefineForClassFields: false` matters when you declare reactive properties as class fields with decorators; the
examples here use `static properties` and `declare` instead, which work either way.

## Checking the installation

```bash
node --input-type=module -e "import('@exponentialcms/lit').then(m => console.log(Object.keys(m)))"
# [ 'ExponentialQueryController', 'expImage', 'getDefaultClient', 'richText', 'setDefaultClient' ]
```
