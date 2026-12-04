/** Rich text and images as Lit templates. */

import { html, nothing, type TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { imageAttributes, type ImageValueLike } from '@exponentialcms/client';
import { parseRichText, toHtml, type RenderOptions, type RichTextDocument } from '@exponentialcms/richtext';

/**
 * A rich text (the stored XML of an `ezxmltext` field, or a tree of `parseRichText()`) as a Lit template.
 * `null`, `undefined` and an empty string render nothing. Malformed XML throws `XmlParseError` while the template is
 * built.
 *
 * Why `unsafeHTML` is safe here: the HTML comes from `toHtml()` of `@exponentialcms/richtext`, which escapes every text
 * and attribute value of the document and keeps links with a safe scheme only (http, https, mailto, tel, a path or an
 * anchor). HTML your own `renderEmbed` or `renderCustom` returns is inserted as it is: escape what you put in it.
 *
 * @param xmlOrDocument - The stored XML, a parsed tree, or nothing.
 * @param options - The options of `toHtml()`: `resolveLink`, `renderEmbed`, `renderCustom`, `headingOffset`.
 *
 * @example
 * ```ts
 * import { html } from 'lit';
 * import { richText } from '@exponentialcms/lit';
 *
 * const xml = '<section><paragraph>Hello <link node_id="5">world</link></paragraph></section>';
 * const view = html`<article>${richText(xml, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) })}</article>`;
 * ```
 */
export function richText(xmlOrDocument: string | RichTextDocument | null | undefined, options: RenderOptions = {}): TemplateResult {
  const document = typeof xmlOrDocument === 'object' && xmlOrDocument !== null ? xmlOrDocument : parseRichText(xmlOrDocument);
  return html`${unsafeHTML(toHtml(document, options))}`;
}

/**
 * The options of {@link expImage}: the srcset aliases, `sizes`, a fallback `alt`, and `loading`.
 *
 * @example
 * ```ts
 * import type { ExpImageOptions } from '@exponentialcms/lit';
 *
 * const hero: ExpImageOptions = { srcSetAliases: ['i480', 'i1200'], sizes: '(min-width: 60em) 50vw, 100vw', alt: 'Photo', loading: 'eager' };
 * ```
 */
export interface ExpImageOptions {
  /** Aliases for the srcset, by width. */
  srcSetAliases?: string[];
  sizes?: string;
  /** Alternative text when the image has none (default ''). */
  alt?: string;
  loading?: 'lazy' | 'eager';
}

/**
 * An `<img>` of an image alias, with width, height, a srcset of other aliases by width, `loading` (default
 * `lazy`) and `decoding="async"`; or Lit's `nothing` when the alias was not asked for or its address is not safe
 * (`javascript:`, `data:`). Lit binds every value as an attribute, escaped. Built on `imageAttributes()` of
 * `@exponentialcms/client`.
 *
 * @param image - The `Image` value (`alt` and `variations`), or nothing.
 * @param alias - The alias for `src`.
 * @param options - See {@link ExpImageOptions}.
 *
 * @example
 * ```ts
 * import { html } from 'lit';
 * import type { ImageValueLike } from '@exponentialcms/client';
 * import { expImage } from '@exponentialcms/lit';
 *
 * declare const image: ImageValueLike; // image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }
 * const view = html`<figure>${expImage(image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' })}</figure>`;
 * ```
 */
export function expImage(image: ImageValueLike | null | undefined, alias: string, options: ExpImageOptions = {}): TemplateResult | typeof nothing {
  const { loading, ...rest } = options;
  const a = imageAttributes(image, alias, rest);
  if (!a) {
    return nothing;
  }
  return html`<img src=${a.src} alt=${a.alt} width=${ifDefined(a.width)} height=${ifDefined(a.height)} srcset=${ifDefined(a.srcset)} sizes=${ifDefined(a.sizes)} loading=${loading ?? 'lazy'} decoding="async">`;
}
