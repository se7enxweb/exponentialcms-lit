# Security

**What this is.** The security model of `@exponentialcms/lit`: what it does to keep pages safe, what remains your job,
and the review checklist for elements that show Exponential content. **When to use it.** Before going live, and in
every review of an element that renders content or holds credentials.

Quick example, the safe defaults in one element:

```ts
import { LitElement, html } from 'lit';
import { ExponentialQueryController, expImage, richText } from '@exponentialcms/lit';

class SafeArticle extends LitElement {
  private q = new ExponentialQueryController<{ node: Article | null }, { alias: string }>(this, {
    document: 'query ($alias: String) { node(urlAlias: $alias) { name ... on ng_article { body { xml } image { alt variations(aliases: ["i480"]) { alias url width height } } } } }',
    variables: { alias: location.pathname.slice(1) }, // a variable, never pasted into the query
  });
  override render() {
    const node = this.q.value?.node;
    // name: escaped by Lit; image: checked and escaped; body: escaped and link-checked by toHtml()
    return node ? html`<h1>${node.name}</h1>${expImage(node.image, 'i480')}${richText(node.body.xml)}` : html``;
  }
}
customElements.define('safe-article', SafeArticle);
```

## What the package does

| Risk | Protection |
|---|---|
| a stale answer overwriting a newer one (wrong content for the current id) | every run has a sequence number; only the latest run may set `value` |
| requests continuing after the element is gone | the request is aborted on disconnect |
| markup in rich text | `richText()` inserts only `toHtml()`'s output: every text and attribute escaped, links limited to safe schemes |
| `javascript:` or `data:` image addresses | `expImage()` renders `nothing` for them; srcset entries are checked one by one |
| attribute injection through image values | Lit binds `src`, `alt`, `srcset`, `sizes` as attributes, escaped |
| query injection | the controller sends `variables` as GraphQL variables |

## What remains your job

- **No personal API key in elements.** Everything in the bundle is public. Anonymous, a public read key, or the
  visitor's own OAuth token only; see [authentication.md](authentication.md).
- **Escape what your `renderEmbed` and `renderCustom` return.** It is inserted as HTML. Use `escapeHtml()` of
  `@exponentialcms/richtext` for every value.
- **Never interpolate input into `document`.** Use `variables`. A document built from a URL or a form is an injection.
- **Never `unsafeHTML` other server strings.** Names, titles and intros are text: bind them with `${...}` and Lit
  escapes them. Only `richText()` may insert HTML, because `toHtml()` built it.
- **CORS on the site**: allow exactly your origins (`AllowedOrigins[]`), never `*` with credentials.
- **Previews**: a page that shows drafts must never be cached by a CDN; render previews on a server and make the
  answer private.
- **Content Security Policy**: the templates add no inline scripts or styles; a strict CSP works unchanged.

## Review checklist

- [ ] no `apiKey()` in browser code
- [ ] every query value is in `variables`
- [ ] `renderEmbed`/`renderCustom` escape every value
- [ ] no `unsafeHTML` other than through `richText()`
- [ ] the site's CORS lists exact origins
- [ ] malformed rich text cannot break the page (parse in a `try`, see [templates.md](templates.md))

Report vulnerabilities privately to the maintainers (info@se7enx.com), not in a public issue.
