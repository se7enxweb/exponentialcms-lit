# Changelog

## 1.0.0 (not released yet)

- Updated: documentation: a guide per topic, deep dives on the query controller and the templates, an API reference
  generated from TSDoc with an example for every export, and 8 runnable examples; CI type-checks every code block of
  the documentation and runs the examples.
- Added: `ExponentialQueryController`: a reactive controller that runs a query for its element, aborts the run before
  and on disconnect, drops stale answers and keeps `value`, `error`, `pending` and `cacheTags`.
- Added: `setDefaultClient()` and `getDefaultClient()`.
- Added: `richText()`: a rich text as a Lit template from the escaped output of `toHtml()`.
- Added: `expImage()`: an `<img>` template of an image alias with a srcset, safe addresses only.
