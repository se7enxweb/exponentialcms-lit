# @exponentialcms/lit

[![CI](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-lit/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

[Lit](https://lit.dev) integration for the [Exponential CMS](https://github.com/se7enxweb/exponential), for developers
who build web components on its GraphQL API: a reactive controller that runs a query for an element, aborts it when
the element leaves the page and drops stale answers, and rich text and image templates. TypeScript, ESM and CommonJS,
Node 20.19+, no runtime dependencies.

## Install

```bash
npm i @exponentialcms/lit @exponentialcms/client @exponentialcms/richtext lit
```

Peer dependencies: `lit` ^3.0.0, `@exponentialcms/client` ^1.0.0, `@exponentialcms/richtext` ^1.0.0. Exponential 6.0
or later with the GraphQL API switched on. More: [docs/installation.md](docs/installation.md).

New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md)
runs Exponential 6 in a container and puts a typed query on a page.

## Quick start

```ts
import { LitElement, html } from 'lit';
import { createClient } from '@exponentialcms/client';
import { ExponentialQueryController, expImage, richText, setDefaultClient } from '@exponentialcms/lit';

setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));

const ARTICLE = 'query ($id: Int) { node(id: $id) { name body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } } }';

class ExpArticle extends LitElement {
  static properties = { nodeId: { type: Number, attribute: 'node-id' } };
  declare nodeId: number;
  private article = new ExponentialQueryController<{ node: Article | null }>(this, { document: ARTICLE, autoRun: false });

  willUpdate(changed: Map<string, unknown>) {
    if (changed.has('nodeId')) void this.article.run({ id: this.nodeId });
  }

  render() {
    const node = this.article.value?.node;
    if (this.article.error) return html`<p>Could not load the article.</p>`;
    if (!node) return html`<p>Loading</p>`;
    return html`
      <h1>${node.name}</h1>
      ${expImage(node.image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' })}
      ${richText(node.body.xml, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) })}
    `;
  }
}
customElements.define('exp-article', ExpArticle);
```

### Rich text and images: templates, and elements

In Lit the unit of reuse for markup is the template, so the rich text and image components of this package are
template functions: `richText()` is what `RichText` is in `@exponentialcms/react`, `expImage()` is `ExpImage`
(width, height, `srcset`, `sizes`, `alt`, lazy loading, unsafe addresses refused). They go into any `html` template of a `LitElement`. Custom elements for pages without Lit, `<exp-richtext>` and `<exp-image>`, come
from [@exponentialcms/web-components](https://github.com/se7enxweb/exponentialcms-web-components) and work inside
Lit templates as well.

## Features

- **A query controller for any element**: runs when the element connects, aborts when it leaves, runs again on
  reconnect; `value`, `error`, `pending`, `cacheTags`; `run(variables)` and `abort()`.
- **No stale answers**: a newer run aborts the one before, and a late answer to a replaced run is dropped.
- **Rich text as a template**: the stored XML of an `ezxmltext` field rendered by `@exponentialcms/richtext`, escaped
  and link-checked, with your link, embed and custom tag renderers.
- **Images**: an `<img>` of an image alias with width, height, a srcset and `sizes`; unsafe addresses render
  `nothing`.
- **Structural types**: any `ReactiveControllerHost` and any client with `execute()`; tests run in Node without a DOM.
- ESM and CommonJS, strict types, no runtime dependencies (Lit, the client and richtext are peers).

## API reference

Every export with its signature and an example: [docs/api-reference.md](docs/api-reference.md) (generated from the
TSDoc of the source by `npm run docs:api`).

| Export | What it does |
|---|---|
| `new ExponentialQueryController(host, { document, variables?, client?, autoRun?, requestOptions? })` | a reactive controller: `value`, `error`, `pending`, `cacheTags`; `run(variables?)` (aborts the run before), `abort()`; runs on connect unless `autoRun: false`, aborts on disconnect; a run cut off by a disconnect runs again on reconnect |
| `setDefaultClient(client)`, `getDefaultClient()` | the client of every controller that is not given one |
| `richText(xmlOrDocument, options?)` | a rich text as a `TemplateResult` (options of `toHtml()`: `resolveLink`, `renderEmbed`, `renderCustom`, `headingOffset`) |
| `expImage(image, alias, options?)` | an `<img>` template of one image alias with width, height and a srcset, or `nothing` |

The host type is structural (`{ addController, requestUpdate }`), so the controller works with `LitElement` and any
other `ReactiveControllerHost`.

### Why `richText()` uses `unsafeHTML`, and why it is safe

Lit has no way to insert a tree of unknown elements other than HTML or building nodes by hand. `richText()` passes the
output of `toHtml()` of `@exponentialcms/richtext` to `unsafeHTML`. That function escapes every text and attribute
value of the document and keeps links with a safe scheme only (`http`, `https`, `mailto`, `tel`, a path or an anchor),
so no markup of the stored XML reaches the page. HTML your own `renderEmbed` or `renderCustom` returns is inserted as
it is: escape what you put in it.

## Configuration

The main options; every option with its full description: [docs/configuration.md](docs/configuration.md). The
package reads no environment variables.

| Function | Option | Type | Default |
|---|---|---|---|
| `ExponentialQueryController` | `document` | `TypedDocument \| string` | (required) |
| `ExponentialQueryController` | `variables` | `TVariables` | none |
| `ExponentialQueryController` | `client` | `QueryClient` | the default client (`setDefaultClient`) |
| `ExponentialQueryController` | `autoRun` | `boolean` | `true` |
| `ExponentialQueryController` | `requestOptions` | `Omit<RequestOptions, 'signal'>` | `{}` |
| `richText` | `resolveLink`, `renderEmbed`, `renderCustom` | functions (options of `toHtml()`) | stored `href`, nothing, a `data-custom` wrapper |
| `richText` | `headingOffset` | `number` | `0` |
| `expImage` | `srcSetAliases` | `string[]` | `[]` |
| `expImage` | `sizes` | `string` | none |
| `expImage` | `alt` | `string` | `''` |
| `expImage` | `loading` | `'lazy' \| 'eager'` | `'lazy'` |

## Errors

The package defines no error classes of its own. The controller never throws: the error of a run lands in `error`.
More: [docs/errors-and-retries.md](docs/errors-and-retries.md).

| Error | When | Where |
|---|---|---|
| `Error('No Exponential client: ...')` | no `options.client` and no default client | `controller.error` |
| `ExponentialGraphQLError`, `ExponentialHttpError`, `ExponentialRateLimitError`, `ExponentialNetworkError`, `ExponentialTimeoutError`, `ExponentialShieldChallengeError` | the request failed | `controller.error` |
| `XmlParseError` (of `@exponentialcms/richtext`) | `richText()` got XML that does not parse | thrown while the template is built |
| none | `expImage()` with a missing or unsafe image | renders `nothing` |

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20.19+, 22, 24 (tests, SSR builds) | yes | yes |
| Lit 3 | yes | yes (3.3) |
| Browsers (current Chrome, Edge, Firefox, Safari) | yes | not tested in CI: the tests check the templates in Node without a DOM |
| Lit SSR | templates yes, controller no (it runs in the browser) | not tested in CI |
| Exponential | 6.0 and later, GraphQL API on | a daily live job |

### Node.js and CommonJS

`lit` is published as ES modules only. The CommonJS build of this package loads it with `require()`, which needs a
Node version that can require ES modules: the package needs Node 20.19 or later (`engines`). Bundlers use the ES
module build.

## Security

- **API keys**: components run in the browser. Use an anonymous client or one that signs in as the visitor; an API
  key in a bundle is public. Keys belong on a server only.
- `expImage()` binds every value as an attribute (escaped by Lit) and renders `nothing` for a `javascript:` or `data:`
  address.
- Values travel as GraphQL variables, never pasted into the document.
- A stale answer never overwrites a newer one; an element that leaves the page aborts its request.
- `richText()` inserts only the escaped output of `toHtml()`; see "Why `richText()` uses `unsafeHTML`" above.
  More: [docs/security.md](docs/security.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client the controller runs.
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext): the rich text parser and HTML renderer.
- [@exponentialcms/web-components](https://github.com/se7enxweb/exponentialcms-web-components): `<exp-node>`, `<exp-richtext>`, `<exp-image>` without a framework.
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): a query cache shared by components.

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, framework developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md) | the first hour |
| [Installation](docs/installation.md), [Configuration](docs/configuration.md) | setup and every option |
| [Query controller](docs/query-controller.md), [Templates](docs/templates.md) | the two parts in depth |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Authentication](docs/authentication.md), [Errors](docs/errors-and-retries.md), [Caching](docs/caching.md) | |
| [SSR, SSG and the edge](docs/rendering-ssr-ssg-edge.md), [Languages](docs/i18n.md) | |
| [Testing](docs/testing.md), [Security](docs/security.md), [Performance](docs/performance.md) | |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md) | help |
| [Exponential background](docs/exponential-background.md) | the server this talks to |
| [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | policy and development |
| [Examples](examples/README.md) | 8 runnable programs |

The longer how-to: [docs/guide.md](docs/guide.md). Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/)
and [github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The checks CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples
```

## Other clients

The same contract, generated for other platforms. The contract itself is described in the
[headless guides](https://github.com/se7enxweb/exponential/tree/main/doc/eng-us/headless) and on
[eZpedia](https://ezpedia.exponential.earth/en/exp/headless).

Every client, integration, library and tool with its registry, version and status, and every platform app of the Exponential app, in one list: [exponentialcms-clients](https://github.com/se7enxweb/exponentialcms-clients).

- **TypeScript**: typed client for browsers, Node.js and edge runtimes. `npm install @exponentialcms/client-typescript` from [npm](https://www.npmjs.com/package/@exponentialcms/client-typescript), source [exponentialcms-client-typescript](https://github.com/se7enxweb/exponentialcms-client-typescript).
- **Dart and Flutter**: client for Dart and Flutter apps on every Flutter platform. `dart pub add exponentialcms_client` from [pub.dev](https://pub.dev/packages/exponentialcms_client), source [exponentialcms-client-dart](https://github.com/se7enxweb/exponentialcms-client-dart).
- **PHP**: client for PHP applications. `composer require se7enxweb/exponentialcms-client-php` from [Packagist](https://packagist.org/packages/se7enxweb/exponentialcms-client-php), source [exponentialcms-client-php](https://github.com/se7enxweb/exponentialcms-client-php).
- **Python**: client for Python, also from PyQt and PyGObject applications. `pip install exponentialcms-client` from [PyPI](https://pypi.org/project/exponentialcms-client/), source [exponentialcms-client-python](https://github.com/se7enxweb/exponentialcms-client-python).
- **Swift and Objective-C**: Swift package for Linux and Apple platforms, with an Objective-C bridge and SwiftUI examples. `.package(url: "https://github.com/se7enxweb/exponentialcms-client-swift.git", from: "0.0.3")` from [Swift Package Index](https://swiftpackageindex.com/se7enxweb/exponentialcms-client-swift), source [exponentialcms-client-swift](https://github.com/se7enxweb/exponentialcms-client-swift).
- **.NET (C#)**: client for .NET 8 and .NET Standard 2.0 (.NET Framework 4.6.2+, Unity, MAUI). `dotnet add package ExponentialCMS.Client` from [NuGet](https://www.nuget.org/packages/ExponentialCMS.Client), source [exponentialcms-client-dotnet](https://github.com/se7enxweb/exponentialcms-client-dotnet).
- **PowerShell**: module on the .NET client for Windows PowerShell 5.1 and PowerShell 7. `Install-Module ExponentialCMS` from [PowerShell Gallery](https://www.powershellgallery.com/packages/ExponentialCMS), source [exponentialcms-powershell](https://github.com/se7enxweb/exponentialcms-powershell).
- **Rust**: async client on reqwest and Tokio, with an optional blocking feature ([docs.rs](https://docs.rs/exponentialcms-client/0.0.1/exponentialcms_client/)). `cargo add exponentialcms-client` from [crates.io](https://crates.io/crates/exponentialcms-client), source [exponentialcms-client-rust](https://github.com/se7enxweb/exponentialcms-client-rust).
- **Go**: client on the standard library's net/http. `go get github.com/se7enxweb/exponentialcms-client-go@v0.0.2` from [pkg.go.dev](https://pkg.go.dev/github.com/se7enxweb/exponentialcms-client-go), source [exponentialcms-client-go](https://github.com/se7enxweb/exponentialcms-client-go).
- **Zig**: native client on std.http.Client and std.json for Zig 0.17 and 0.16. `zig fetch --save git+https://github.com/se7enxweb/exponentialcms-client-zig#v0.0.2` from [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-zig/releases), source [exponentialcms-client-zig](https://github.com/se7enxweb/exponentialcms-client-zig).
- **WebAssembly (WASI)**: WASI 0.2 component built from the Rust client on wasi-http, for wasmtime, jco (Node.js and browsers), Spin and wasmCloud. `wkg oci pull ghcr.io/se7enxweb/exponentialcms-client-wasm:0.0.2` from [GitHub Container Registry](https://github.com/se7enxweb/exponentialcms-client-wasm/pkgs/container/exponentialcms-client-wasm), source [exponentialcms-client-wasm](https://github.com/se7enxweb/exponentialcms-client-wasm).
- **Kotlin and Java**: client for Android (API 24+) and the JVM (11+). `implementation("earth.exponential:exponentialcms-client:0.0.3")` from [Maven Central](https://central.sonatype.com/artifact/earth.exponential/exponentialcms-client), source [exponentialcms-client-kotlin](https://github.com/se7enxweb/exponentialcms-client-kotlin).
- **Java**: pure Java client for Java 11+ on java.net.http and Jackson, synchronous and CompletableFuture, with a JPMS module. `implementation("earth.exponential:exponentialcms-client-java:0.0.2")` from [Maven Central](https://central.sonatype.com/artifact/earth.exponential/exponentialcms-client-java), source [exponentialcms-client-java](https://github.com/se7enxweb/exponentialcms-client-java).
- **Ruby**: client for Ruby 3.1+ on Faraday 2. `gem install exponentialcms-client` from [RubyGems](https://rubygems.org/gems/exponentialcms-client), source [exponentialcms-client-ruby](https://github.com/se7enxweb/exponentialcms-client-ruby).
- **CFML**: components for Lucee 5.4 and 6, Adobe ColdFusion 2021 to 2025 and BoxLang on cfhttp, also a ColdBox and CommandBox module. Source on GitHub; the ForgeBox release is pending, source [exponentialcms-client-cfml](https://github.com/se7enxweb/exponentialcms-client-cfml).
- **Elixir and Erlang**: client on Req and Finch with Telemetry events, and the module exponentialcms for Erlang and rebar3. `{:exponentialcms_client, "~> 0.0.2"}` from [Hex](https://hex.pm/packages/exponentialcms_client), source [exponentialcms-client-elixir](https://github.com/se7enxweb/exponentialcms-client-elixir).
- **Lua**: client for Lua 5.1 to 5.4 and LuaJIT, on OpenResty (lua-resty-http), LuaSocket and Neovim. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-lua/releases), source [exponentialcms-client-lua](https://github.com/se7enxweb/exponentialcms-client-lua).
- **Perl**: CPAN distribution for Perl 5.16 and later, on HTTP::Tiny, LWP or Mojo::UserAgent. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-perl/releases), source [exponentialcms-client-perl](https://github.com/se7enxweb/exponentialcms-client-perl).
- **Tcl**: package for Tcl 8.6 and 9, on the http and tls packages. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-tcl/releases), source [exponentialcms-client-tcl](https://github.com/se7enxweb/exponentialcms-client-tcl).
- **R**: R package on httr2, with content lists as data frames (tibbles when installed). From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-r/releases), source [exponentialcms-client-r](https://github.com/se7enxweb/exponentialcms-client-r).
- **Julia**: Julia package ExponentialCMS on HTTP.jl and JSON3, with typed results. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-julia/releases), source [exponentialcms-client-julia](https://github.com/se7enxweb/exponentialcms-client-julia).
- **D**: DUB package on Phobos (std.net.curl, std.json) for DMD and LDC on Linux, macOS and Windows. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-d/releases), source [exponentialcms-client-d](https://github.com/se7enxweb/exponentialcms-client-d).
- **Pascal**: client for Free Pascal 3.2+ and Delphi, with a Lazarus package; fphttpclient and fpjson. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-pascal/releases), source [exponentialcms-client-pascal](https://github.com/se7enxweb/exponentialcms-client-pascal).
- **Nim**: client on std/httpclient and std/json for Nim 2.2 and 2.0. `requires "https://github.com/se7enxweb/exponentialcms-client-nim#v0.0.1"` from [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-nim/releases), source [exponentialcms-client-nim](https://github.com/se7enxweb/exponentialcms-client-nim).
- **Crystal**: shard on HTTP::Client and JSON::Serializable for Crystal 1.10+, no dependencies. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-crystal/releases), source [exponentialcms-client-crystal](https://github.com/se7enxweb/exponentialcms-client-crystal).
- **Ada**: Alire crate for Ada 2012 and later on the Ada Web Server client (HTTP and HTTPS) and GNATCOLL.JSON. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-ada/releases), source [exponentialcms-client-ada](https://github.com/se7enxweb/exponentialcms-client-ada).
- **C++/Qt**: library for KDE and other Qt 5 and Qt 6 applications, built with CMake. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-qt/releases), source [exponentialcms-client-qt](https://github.com/se7enxweb/exponentialcms-client-qt).
- **Vala/GObject**: library for GNOME applications, built with Meson. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-vala/releases), source [exponentialcms-client-vala](https://github.com/se7enxweb/exponentialcms-client-vala).
- **Haiku**: native C++ on the Network Kit, with a HaikuPorts recipe. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-haiku/releases), source [exponentialcms-client-haiku](https://github.com/se7enxweb/exponentialcms-client-haiku).
- **Amiga**: C89 library for AmigaOS 3.x with HTTPS through AmiSSL, also AmigaOS 4.x and MorphOS, as LHA archives. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-amiga/releases), source [exponentialcms-client-amiga](https://github.com/se7enxweb/exponentialcms-client-amiga).
- **C++/WinRT**: header-only client for Windows 10 1809+ desktop and packaged apps, with a vcpkg port. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-cppwinrt/releases), source [exponentialcms-client-cppwinrt](https://github.com/se7enxweb/exponentialcms-client-cppwinrt).
- **C++**: standard C++17 library on libcurl and nlohmann/json for Linux, macOS and Windows, with a CMake package, pkg-config, a vcpkg port and a Conan recipe. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-cpp/releases), source [exponentialcms-client-cpp](https://github.com/se7enxweb/exponentialcms-client-cpp).
- **C for Windows**: WinHTTP client from Windows 7 SP1 to 11, with a legacy build for Windows 2000 to Vista. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-win32/releases), source [exponentialcms-client-win32](https://github.com/se7enxweb/exponentialcms-client-win32).
- **C for DOS**: client for 32-bit DOS with DJGPP and Watt-32, TLS through Mbed TLS. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-dos/releases), source [exponentialcms-client-dos](https://github.com/se7enxweb/exponentialcms-client-dos).
- **C for POSIX and embedded systems**: libexponentialcms for Linux, the BSDs, macOS and illumos (libcurl or Mbed TLS) and for ESP-IDF, Zephyr and FreeRTOS with lwIP, with expcat and the curses reader expread; the canonical copy of the shared C core. From [GitHub releases](https://exponential.gateway.scarf.sh/exponentialcms-client-c/releases), source [exponentialcms-client-c](https://github.com/se7enxweb/exponentialcms-client-c).
- **COBOL**: batch programs on fixed-length records generated from the contract: GnuCOBOL 3.x on libexponentialcms (Linux, the BSDs, macOS, Windows) and a z/OS Enterprise COBOL set on the Client Web Enablement Toolkit (HWTHTTP, HWTJSON). From [GitHub releases](https://github.com/se7enxweb/exponentialcms-client-cobol/releases), source [exponentialcms-client-cobol](https://github.com/se7enxweb/exponentialcms-client-cobol).
- **OCaml**: client on cohttp-lwt-unix and Yojson, records and variants for every schema, results with the API's problem details. Source on GitHub; the opam release is pending, source [exponentialcms-client-ocaml](https://github.com/se7enxweb/exponentialcms-client-ocaml).
- **Haskell**: client on http-client and http-client-tls with aeson records, errors as values with the API's problem details, and a replaceable transport for tests. Source on GitHub; the Hackage release is pending, source [exponentialcms-client-haskell](https://github.com/se7enxweb/exponentialcms-client-haskell).
- **F#**: records, Async and Task functions with Result errors, on top of the .NET client ExponentialCMS.Client. Source on GitHub; the NuGet release is pending, source [exponentialcms-client-fsharp](https://github.com/se7enxweb/exponentialcms-client-fsharp).
- **Scala**: client for Scala 3 and 2.13 on sttp client 4 and circe, for any sttp backend (JDK HTTP client, Futures, cats-effect, ZIO). `libraryDependencies += "earth.exponential" %% "exponentialcms-client-scala" % "0.0.1"` from [Maven Central](https://central.sonatype.com/artifact/earth.exponential/exponentialcms-client-scala_3), source [exponentialcms-client-scala](https://github.com/se7enxweb/exponentialcms-client-scala).
- **Clojure**: data-oriented client on hato (the JDK's HttpClient) and jsonista, with the contract as data, for Clojure 1.11+ on JDK 11+. Source on GitHub; the Clojars release is pending, source [exponentialcms-client-clojure](https://github.com/se7enxweb/exponentialcms-client-clojure).
- **Flutter example**: a reader app built on the Dart client, source [exponentialcms-example-flutter](https://github.com/se7enxweb/exponentialcms-example-flutter).
- **Swift server example**: a Vapor web server that renders a site and serves JSON for apps, built on the Swift client, source [exponential-swift-server](https://github.com/se7enxweb/exponential-swift-server).

### Framework integrations

- **React**: React bindings for the Exponential CMS: provider, query hook, rich text and image components. `npm install @exponentialcms/react` from [npm](https://www.npmjs.com/package/@exponentialcms/react), source [exponentialcms-react](https://github.com/se7enxweb/exponentialcms-react).
- **Next.js**: Next.js App Router integration for the Exponential CMS: revalidation by cache tags and draft previews. `npm install @exponentialcms/next` from [npm](https://www.npmjs.com/package/@exponentialcms/next), source [exponentialcms-next](https://github.com/se7enxweb/exponentialcms-next).
- **React Router and Remix**: React Router 7 (framework mode) and Remix integration for the Exponential CMS: queries in loaders with the purge tags of the page, header merging for routes, the webhook action and the draft preview loaders. `npm install @exponentialcms/react-router` from [npm](https://www.npmjs.com/package/@exponentialcms/react-router), source [exponentialcms-react-router](https://github.com/se7enxweb/exponentialcms-react-router).
- **Vue**: Vue 3 integration for the Exponential CMS: a plugin that provides the client, a query composable that follows reactive variables and drops stale answers, and rich text and image components built with render functions. `npm install @exponentialcms/vue` from [npm](https://www.npmjs.com/package/@exponentialcms/vue), source [exponentialcms-vue](https://github.com/se7enxweb/exponentialcms-vue).
- **Nuxt**: Nuxt integration for the Exponential CMS: query composable on useAsyncData and a tag index for the Nitro cache. `npm install @exponentialcms/nuxt` from [npm](https://www.npmjs.com/package/@exponentialcms/nuxt), source [exponentialcms-nuxt](https://github.com/se7enxweb/exponentialcms-nuxt).
- **Angular**: Angular integration for the Exponential CMS: the client as a provider, queries that hydrate through TransferState, the page's purge tags. `npm install @exponentialcms/angular` from [npm](https://www.npmjs.com/package/@exponentialcms/angular), source [exponentialcms-angular](https://github.com/se7enxweb/exponentialcms-angular).
- **SvelteKit**: SvelteKit integration for the Exponential CMS: queries in load functions with the page's purge tags, the webhook route and draft previews. `npm install @exponentialcms/sveltekit` from [npm](https://www.npmjs.com/package/@exponentialcms/sveltekit), source [exponentialcms-sveltekit](https://github.com/se7enxweb/exponentialcms-sveltekit).
- **Astro**: Astro integration for the Exponential CMS: content loader, webhook endpoint and cache tag header. `npm install @exponentialcms/astro` from [npm](https://www.npmjs.com/package/@exponentialcms/astro), source [exponentialcms-astro](https://github.com/se7enxweb/exponentialcms-astro).
- **SolidJS and SolidStart**: SolidJS and SolidStart integration for the Exponential CMS: a query resource that aborts stale requests and exposes cache tags, webhook and preview routes, cache-tag headers for server functions, and safe rich text and image helpers. `npm install @exponentialcms/solid` from [npm](https://www.npmjs.com/package/@exponentialcms/solid), source [exponentialcms-solid](https://github.com/se7enxweb/exponentialcms-solid).
- **Qwik City**: Qwik City integration for the Exponential CMS: queries in routeLoader$ with the purge tags of the page, the webhook end point as onPost and the draft preview routes as onGet. `npm install @exponentialcms/qwik` from [npm](https://www.npmjs.com/package/@exponentialcms/qwik), source [exponentialcms-qwik](https://github.com/se7enxweb/exponentialcms-qwik).
- **Lit** (this repo): Lit integration for the Exponential CMS: a reactive controller for queries that aborts on disconnect and drops stale answers, and rich text and image templates. `npm install @exponentialcms/lit` from [npm](https://www.npmjs.com/package/@exponentialcms/lit), source [exponentialcms-lit](https://github.com/se7enxweb/exponentialcms-lit).
- **Ember**: Ember integration for the Exponential CMS: plain-function template helpers for rich text and images, a deduplicating, tag-invalidated store for route model hooks, and live invalidation over subscriptions. `npm install @exponentialcms/ember` from [npm](https://www.npmjs.com/package/@exponentialcms/ember), source [exponentialcms-ember](https://github.com/se7enxweb/exponentialcms-ember).
- **Gatsby**: Gatsby 5 source plugin for the Exponential CMS: ExponentialContent nodes from a cursor walk that deletes nothing when it fails, explicit base types, and incremental builds through the plugin cache. `npm install @exponentialcms/gatsby` from [npm](https://www.npmjs.com/package/@exponentialcms/gatsby), source [exponentialcms-gatsby](https://github.com/se7enxweb/exponentialcms-gatsby).
- **Eleventy**: Eleventy 3 integration for the Exponential CMS: rich text and image filters, an async shortcode, global data, and collections for _data files built on a cursor walk that fails the build instead of publishing a partial site. `npm install @exponentialcms/eleventy` from [npm](https://www.npmjs.com/package/@exponentialcms/eleventy), source [exponentialcms-eleventy](https://github.com/se7enxweb/exponentialcms-eleventy).
- **Docusaurus**: Docusaurus 3 integration for the Exponential CMS: a plugin that loads content into global data, and an exporter that writes Markdown docs with escaped frontmatter and MDX-safe bodies, removing only files it wrote, after a complete walk. `npm install @exponentialcms/docusaurus` from [npm](https://www.npmjs.com/package/@exponentialcms/docusaurus), source [exponentialcms-docusaurus](https://github.com/se7enxweb/exponentialcms-docusaurus).
- **VitePress**: VitePress integration for the Exponential CMS: data loaders for *.data.ts files and dynamic route paths with rich text as Markdown that VitePress's Vue compiler cannot misread, built on a cursor walk that fails the build when incomplete. `npm install @exponentialcms/vitepress` from [npm](https://www.npmjs.com/package/@exponentialcms/vitepress), source [exponentialcms-vitepress](https://github.com/se7enxweb/exponentialcms-vitepress).
- **Deno Fresh**: Fresh 2 (Deno) integration for the Exponential CMS: a middleware with a query function on ctx.state that tags responses with the purge tags of every answer, the webhook handler and the draft preview handlers. `npm install @exponentialcms/deno-fresh` from [npm](https://www.npmjs.com/package/@exponentialcms/deno-fresh), source [exponentialcms-deno-fresh](https://github.com/se7enxweb/exponentialcms-deno-fresh).
- **Web components**: Framework-free custom elements for the Exponential CMS: <exp-node> fills a template with the text of a node, <exp-richtext> renders rich text safely and <exp-image> renders an image alias. `npm install @exponentialcms/web-components` from [npm](https://www.npmjs.com/package/@exponentialcms/web-components), source [exponentialcms-web-components](https://github.com/se7enxweb/exponentialcms-web-components).
- **Expo and React Native**: Expo and React Native bindings for the Exponential CMS: native rich text, image sources and secure-store auth. `npm install @exponentialcms/expo` from [npm](https://www.npmjs.com/package/@exponentialcms/expo), source [exponentialcms-expo](https://github.com/se7enxweb/exponentialcms-expo).
- **Electron**: Electron integration for the Exponential CMS: the client and its API key stay in the main process, renderers run named operations of an allow-list over IPC, and the key is stored encrypted with safeStorage. `npm install @exponentialcms/electron` from [npm](https://www.npmjs.com/package/@exponentialcms/electron), source [exponentialcms-electron](https://github.com/se7enxweb/exponentialcms-electron).
- **Tauri**: Tauri integration for the Exponential CMS: the web view's client sends requests through a Tauri command that adds the API key from the OS keyring on the Rust side, so the key never reaches the web view. `npm install @exponentialcms/tauri` from [npm](https://www.npmjs.com/package/@exponentialcms/tauri), source [exponentialcms-tauri](https://github.com/se7enxweb/exponentialcms-tauri).
- **Edge runtimes**: Edge runtime integration for the Exponential CMS (Cloudflare Workers, Vercel and Netlify edge functions, Deno Deploy): the webhook fetch handler, query answers cached in the Cache API by purge tag, and tag purges for Cloudflare and Netlify. `npm install @exponentialcms/edge` from [npm](https://www.npmjs.com/package/@exponentialcms/edge), source [exponentialcms-edge](https://github.com/se7enxweb/exponentialcms-edge).
- **Node servers**: Node server integration for the Exponential CMS: the webhook route that drops cached pages on content changes, draft previews and CDN cache tags for Express, Fastify, Hono and NestJS, on shared raw-body and Web Request helpers. `npm install @exponentialcms/node` from [npm](https://www.npmjs.com/package/@exponentialcms/node), source [exponentialcms-node](https://github.com/se7enxweb/exponentialcms-node).

### Libraries and tooling

- **GraphQL client**: Typed, dependency-free TypeScript client for the Exponential CMS GraphQL API. `npm install @exponentialcms/client` from [npm](https://www.npmjs.com/package/@exponentialcms/client), source [exponentialcms-client](https://github.com/se7enxweb/exponentialcms-client).
- **Feature-set API client**: The typed client of the Exponential feature sets, generated from the kernel's reference OpenAPI document. `npm install @exponentialcms/api` from [npm](https://www.npmjs.com/package/@exponentialcms/api), source [exponentialcms-api](https://github.com/se7enxweb/exponentialcms-api).
- **Code generator**: TypeScript types for the content classes of an Exponential CMS siteaccess. `npm install @exponentialcms/codegen` from [npm](https://www.npmjs.com/package/@exponentialcms/codegen), source [exponentialcms-codegen](https://github.com/se7enxweb/exponentialcms-codegen).
- **Field types**: Field value types and mutation value formats of the Exponential CMS GraphQL API. `npm install @exponentialcms/datatypes` from [npm](https://www.npmjs.com/package/@exponentialcms/datatypes), source [exponentialcms-datatypes](https://github.com/se7enxweb/exponentialcms-datatypes).
- **Query builder**: A typed query builder for the Exponential CMS GraphQL API. `npm install @exponentialcms/query` from [npm](https://www.npmjs.com/package/@exponentialcms/query), source [exponentialcms-query](https://github.com/se7enxweb/exponentialcms-query).
- **Mutations**: Typed mutations of the Exponential CMS GraphQL API. `npm install @exponentialcms/write` from [npm](https://www.npmjs.com/package/@exponentialcms/write), source [exponentialcms-write](https://github.com/se7enxweb/exponentialcms-write).
- **Rich text**: The rich text of the Exponential CMS as a typed tree, rendered to HTML, text or Markdown. `npm install @exponentialcms/richtext` from [npm](https://www.npmjs.com/package/@exponentialcms/richtext), source [exponentialcms-richtext](https://github.com/se7enxweb/exponentialcms-richtext).
- **Forms**: Forms of an Exponential site (information collection) for any front end: per-class form definitions, Zod and Valibot schemas generated from the content classes, validation by the kernel's own rules, submit with typed errors, a honeypot and idempotency keys, and adapters for React, Vue, Solid and Qwik. `npm install @exponentialcms/forms` from [npm](https://www.npmjs.com/package/@exponentialcms/forms), source [exponentialcms-forms](https://github.com/se7enxweb/exponentialcms-forms).
- **Sign-in (OAuth and OpenID Connect)**: Sign users of an Exponential site, or any OpenID Connect provider, into apps: authorization code with PKCE where the site's own web form does login and two-step sign-in, single-flight token refresh, a browser redirect flow, a back end for front end with an encrypted HttpOnly cookie, and id_token validation with JWKS. `npm install @exponentialcms/auth` from [npm](https://www.npmjs.com/package/@exponentialcms/auth), source [exponentialcms-auth](https://github.com/se7enxweb/exponentialcms-auth).
- **Live updates**: Live updates for front ends of an Exponential site: one shared SSE or WebSocket connection per tab or per browser, resumed with Last-Event-ID, and cache-tag invalidation that refetches exactly the queries an event made stale, with adapters for React, Vue, TanStack Query, SWR, Next.js, Nuxt and SvelteKit and a server relay for back ends fo. `npm install @exponentialcms/realtime` from [npm](https://www.npmjs.com/package/@exponentialcms/realtime), source [exponentialcms-realtime](https://github.com/se7enxweb/exponentialcms-realtime).
- **Commerce**: The shop of an Exponential site for any front end: exact money with the kernel's rounding, VAT per country, prices of ezprice and ezmultiprice fields, a basket, checkout, order and business-customer client over the proposed shop API, a back end for front end that keeps the basket token on the server and never trusts client totals, and Rea. `npm install @exponentialcms/commerce` from [npm](https://www.npmjs.com/package/@exponentialcms/commerce), source [exponentialcms-commerce](https://github.com/se7enxweb/exponentialcms-commerce).
- **Exponential Layouts**: Exponential Layouts (the page builder of the Exponential CMS) in React, Vue, Svelte and Astro: a typed layout, zone and block model, a block registry, zone linking and cache tags; and a click-to-edit overlay that writes drafts, updates the preview over postMessage without a reload, and publishes with a separate Publish button. `npm install @exponentialcms/layouts` from [npm](https://www.npmjs.com/package/@exponentialcms/layouts), source [exponentialcms-layouts](https://github.com/se7enxweb/exponentialcms-layouts).
- **Mock API**: An in-memory mock of Exponential's GraphQL API for unit and end-to-end tests: real GraphQL execution against the site's schema, fixture and generated content, mutations, cache tags, persisted queries, keys, faults, subscriptions and signed webhooks, with a fetch and an HTTP server. `npm install @exponentialcms/mock` from [npm](https://www.npmjs.com/package/@exponentialcms/mock), source [exponentialcms-mock](https://github.com/se7enxweb/exponentialcms-mock).
- **Developer tools**: Developer tools for the Exponential CMS TypeScript SDK, without a browser extension: a client middleware that records each request (cache tags, schema hash, request id, cache state, rate limit, error codes), an overlay element for development, and the exponential-devtools command line. `npm install @exponentialcms/devtools` from [npm](https://www.npmjs.com/package/@exponentialcms/devtools), source [exponentialcms-devtools](https://github.com/se7enxweb/exponentialcms-devtools).
- **AI agent tools**: Typed tools for AI agents on the Exponential CMS: read tools, Exponential Tron's tools and their types, adapters for the Vercel AI SDK, LangChain.js and Mastra. `npm install @exponentialcms/ai-tools` from [npm](https://www.npmjs.com/package/@exponentialcms/ai-tools), source [exponentialcms-ai-tools](https://github.com/se7enxweb/exponentialcms-ai-tools).
- **Shared CI**: the shared CI of the @exponentialcms TypeScript packages: the reusable package workflow, the cross-repository version and type sync check, and the internal pin updates, source [exponentialcms-ci](https://github.com/se7enxweb/exponentialcms-ci).

### Tools

- **Command line and shells**: `exp`, the content tree as a file system, with an interactive shell and completion for bash, zsh and fish. `pipx install exponentialcms-cli` from [PyPI](https://pypi.org/project/exponentialcms-cli/), source [exponentialcms-cli](https://github.com/se7enxweb/exponentialcms-cli).
- **DuckDB extension**: table functions exp_children, exp_search, exp_content, exp_resolve and exp_classes, with filter pushdown, paging and secrets. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-duckdb/releases), source [exponentialcms-duckdb](https://github.com/se7enxweb/exponentialcms-duckdb).
- **PostgreSQL foreign data wrapper**: foreign tables exp_locations, exp_content and exp_search, IMPORT FOREIGN SCHEMA per content class, qual and LIMIT pushdown. From [GitHub releases](https://github.com/se7enxweb/exponentialcms-pg-fdw/releases), source [exponentialcms-pg-fdw](https://github.com/se7enxweb/exponentialcms-pg-fdw).
- **Exponential Edge (Swift web front end)**: a Vapor server in front of one Exponential installation or a cluster: SSR with Leaf, static pages renewed by the publish webhook, API and GraphQL routes, image aliases, preview, Valkey/Redis cache, failover between backend nodes. `docker pull ghcr.io/se7enxweb/exponential-edge:0.1.0` from [GitHub Container Registry](https://github.com/se7enxweb/exponential-edge/pkgs/container/exponential-edge), source [exponential-edge](https://github.com/se7enxweb/exponential-edge).
- **The Exponential app**: read, edit and administer any Exponential site; eight apps from one specification: Flutter, the web (PWA), SwiftUI, WinUI 3, Qt for KDE, GTK for GNOME, Jetpack Compose and Haiku. From [GitHub releases](https://github.com/se7enxweb/exponential-app/releases), source [exponential-app](https://github.com/se7enxweb/exponential-app).
- **fork-exponential**: forks the official Exponential repositories into a GitHub organization or user account, keeps the forks in sync and reports how far each is ahead or behind; a PHP 8.0 to 8.6 command line tool. From [Packagist](https://packagist.org/packages/se7enxweb/fork-exponential), source [fork-exponential](https://github.com/se7enxweb/fork-exponential).

<img referrerpolicy="no-referrer-when-downgrade" src="https://static.scarf.sh/a.png?x-pxid=869297bb-1dda-405a-a9e2-5536a4422dde" alt="" />

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
