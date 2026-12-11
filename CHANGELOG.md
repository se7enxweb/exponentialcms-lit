# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-09)

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Updated: the documentation names `richText()` and `expImage()` as the Lit form of the `RichText` and `ExpImage`
  components of the other packages, and points to the custom elements of `@exponentialcms/web-components`.
- Updated: README follows the package standard (install, quick start, API reference, configuration, errors,
  runtime compatibility with what CI really tests, security, related packages, documentation, contributing).
- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
- Updated: documentation: a guide per topic, deep dives on the query controller and the templates, an API reference
  generated from TSDoc with an example for every export, and 8 runnable examples; CI type-checks every code block of
  the documentation and runs the examples.
- Added: `ExponentialQueryController`: a reactive controller that runs a query for its element, aborts the run before
  and on disconnect, drops stale answers and keeps `value`, `error`, `pending` and `cacheTags`.
- Added: `setDefaultClient()` and `getDefaultClient()`.
- Added: `richText()`: a rich text as a Lit template from the escaped output of `toHtml()`.
- Added: `expImage()`: an `<img>` template of an image alias with a srcset, safe addresses only.
