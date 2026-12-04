# 06: Rich text

**Shows:** `richText()` with stored XML and with a parsed tree; `resolveLink`, `renderEmbed` (escaped with
`escapeHtml()`), `headingOffset`; empty input; unsafe links; escaped text; and the `XmlParseError` of malformed XML.

```bash
npm run build && npm run examples -- 06
```

In an element, put `richText(node.body.xml, options)` inside the `html` template of `render()`. See
[docs/templates.md](../../docs/templates.md) for every case.
