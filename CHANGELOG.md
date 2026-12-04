# Changelog

## 1.0.0 (not released yet)

- Added: `ExponentialQueryController`: a reactive controller that runs a query for its element, aborts the run before
  and on disconnect, drops stale answers and keeps `value`, `error`, `pending` and `cacheTags`.
- Added: `setDefaultClient()` and `getDefaultClient()`.
- Added: `richText()`: a rich text as a Lit template from the escaped output of `toHtml()`.
- Added: `expImage()`: an `<img>` template of an image alias with a srcset, safe addresses only.
