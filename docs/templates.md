# Rich text and image templates (deep dive)

**What this is.** How `richText()` and `expImage()` turn Exponential's rich text and images into Lit templates, why
they are safe, and every case they handle. **When to use it.** Rendering article bodies and images in Lit elements.

Quick example:

```ts
import { html } from 'lit';
import type { ImageValueLike } from '@exponentialcms/client';
import { expImage, richText } from '@exponentialcms/lit';

declare const node: { body: { xml: string }; image: ImageValueLike | null };
const view = html`${expImage(node.image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' })}${richText(node.body.xml)}`;
```

## `richText()`

```text
richText(xmlOrDocument, options?) => TemplateResult
```

| Input | Result |
|---|---|
| the stored XML of an `ezxmltext` field (`body { xml }`) | the HTML of `toHtml()` inside the template |
| a tree of `parseRichText()` | the same, without parsing again |
| `null`, `undefined`, `''`, whitespace | an empty template |
| malformed XML | **throws** `XmlParseError` (from `@exponentialcms/richtext`) while the template is built |

Since a throw in `render()` breaks the element's render, parse untrusted or possibly broken XML yourself:

```ts
import { html } from 'lit';
import { parseRichText, XmlParseError, type RichTextDocument } from '@exponentialcms/richtext';
import { richText } from '@exponentialcms/lit';

function safeBody(xml: string | null | undefined) {
  let tree: RichTextDocument;
  try {
    tree = parseRichText(xml);
  } catch (error) {
    if (error instanceof XmlParseError) return html`<p>This text cannot be shown.</p>`;
    throw error;
  }
  return richText(tree);
}
```

Parsing once and passing the tree also saves work when an element renders the same body often.

### What the HTML contains

`toHtml()` writes paragraphs, headings, lists, tables, links, emphasis, line breaks, literal blocks and custom tags.
Every text and attribute value is escaped; link addresses pass a safe-scheme check (`http`, `https`, `mailto`, `tel`,
a path, a query or an anchor). The full element table is in the documentation of `@exponentialcms/richtext`.

### Links

```ts
import { html } from 'lit';
import { richText } from '@exponentialcms/lit';

declare const xml: string;
html`${richText(xml, {
  resolveLink: (link) => {
    if (link.nodeId) return `/node/${link.nodeId}`; // links to content
    return undefined;                                // keep the stored href
  },
})}`;
```

Return `null` to render a link's text without a link.

### Embedded objects and custom tags

`renderEmbed(attributes, inline)` and `renderCustom(name, attributes, childrenHtml, inline)` return HTML strings that
are inserted **as they are**. Escape every value you put in them:

```ts
import { html } from 'lit';
import { escapeHtml } from '@exponentialcms/richtext';
import { richText } from '@exponentialcms/lit';

declare const xml: string;
html`${richText(xml, {
  renderEmbed: (embed) => (embed.objectId ? `<exp-embed object-id="${escapeHtml(String(embed.objectId))}"></exp-embed>` : null),
})}`;
```

An embed can be another custom element: it upgrades when it is defined, and can load its own data with a controller.

### Why `unsafeHTML` is safe here

Lit cannot insert a tree of elements it does not know other than as HTML. `richText()` passes `toHtml()`'s output to
`unsafeHTML`. Nothing of the stored XML reaches the page as markup: text is escaped and links are checked by
`toHtml()`. The only HTML that is not checked is what your own `renderEmbed` and `renderCustom` return.

### Styling

The HTML is inserted into the element's shadow root (or light DOM). Style it from the element's `static styles`:

```ts
import { LitElement, css, html } from 'lit';
import { richText } from '@exponentialcms/lit';

class ExpBody extends LitElement {
  static override styles = css`p { line-height: 1.6 } a { color: inherit }`;
  declare xml: string;
  static override properties = { xml: { type: String } };
  override render() {
    return html`${richText(this.xml)}`;
  }
}
customElements.define('exp-body', ExpBody);
```

## `expImage()`

```text
expImage(image, alias, options?) => TemplateResult | typeof nothing
```

It is built on `imageAttributes()` of `@exponentialcms/client`:

| Case | Result |
|---|---|
| the alias is in `variations` with a safe URL | `<img src alt width height srcset sizes loading decoding="async">` |
| the alias was not asked for | `nothing` |
| the alias's URL is unsafe (`javascript:`, `data:`, `//other-host`) | `nothing` |
| `image` is `null` or `undefined` | `nothing` |
| a srcset alias is missing, unsafe, or has no positive integer width | left out of the srcset |
| no srcset alias passes | no `srcset`, and no `sizes` |
| `alt` missing or empty | `options.alt`, else `''` (decorative) |
| `width`/`height` unknown | the attribute is left out (`ifDefined`) |

`width` and `height`: a current `@exponentialcms/client` writes them only when they are positive integers; older
client versions wrote any truthy value. Install a current client.

Ask for the variations you use, in the query:

```graphql
image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
```

`loading` is `lazy` by default; pass `loading: 'eager'` for the image at the top of the page (the largest contentful
paint), and give it a `sizes` that matches your layout.

## The same components in the other packages

`richText()` and `expImage()` are this package's form of the components every framework package of Exponential has:

| Here (Lit) | React, Next.js, React Router | Solid, Qwik | Without a framework |
|---|---|---|---|
| `richText(xml, options)` | `<RichText xml>` | `<RichText xml>` | `<exp-richtext>` of `@exponentialcms/web-components` |
| `expImage(image, alias, options)` | `<ExpImage image alias>` | `<ExpImage image alias>` | `<exp-image>` of `@exponentialcms/web-components` |

They render the same rich text model (`@exponentialcms/richtext`) and the same image attributes (`imageAttributes()` of
`@exponentialcms/client`). The custom elements of `@exponentialcms/web-components` can be used inside a Lit template
as they are, for example where a page mixes Lit and plain HTML.
