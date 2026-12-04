/** Rich text and images as Lit templates. */

import { html, nothing, type TemplateResult } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { imageAttributes, type ImageValueLike } from '@exponentialcms/client';
import { parseRichText, toHtml, type RenderOptions, type RichTextDocument } from '@exponentialcms/richtext';

/**
 * A rich text (the stored XML or a tree of parseRichText()) as a template.
 *
 *   render() { return html`<article>${richText(this.node.body.xml, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) })}</article>`; }
 *
 * Why unsafeHTML is safe here: the HTML comes from toHtml() of @exponentialcms/richtext, which escapes every text and
 * attribute value of the document and keeps links with a safe scheme only (http, https, mailto, tel, a path or an
 * anchor). Nothing of the stored XML reaches the page as markup. HTML returned by your own renderEmbed or renderCustom
 * is inserted as it is: escape what you put in it.
 */
export function richText(xmlOrDocument: string | RichTextDocument | null | undefined, options: RenderOptions = {}): TemplateResult {
  const document = typeof xmlOrDocument === 'object' && xmlOrDocument !== null ? xmlOrDocument : parseRichText(xmlOrDocument);
  return html`${unsafeHTML(toHtml(document, options))}`;
}

export interface ExpImageOptions {
  /** Aliases for the srcset, by width. */
  srcSetAliases?: string[];
  sizes?: string;
  /** Alternative text when the image has none (default ''). */
  alt?: string;
  loading?: 'lazy' | 'eager';
}

/**
 * An <img> of an image alias with width, height and a srcset of other aliases, or nothing when the alias was not asked
 * for or its address is not safe (javascript:, data:). Lit sets every value as an attribute, escaped.
 *
 *   html`${expImage(this.node.image, 'i1200', { srcSetAliases: ['i480', 'i1200'], sizes: '100vw' })}`
 */
export function expImage(image: ImageValueLike | null | undefined, alias: string, options: ExpImageOptions = {}): TemplateResult | typeof nothing {
  const { loading, ...rest } = options;
  const a = imageAttributes(image, alias, rest);
  if (!a) {
    return nothing;
  }
  return html`<img src=${a.src} alt=${a.alt} width=${ifDefined(a.width)} height=${ifDefined(a.height)} srcset=${ifDefined(a.srcset)} sizes=${ifDefined(a.sizes)} loading=${loading ?? 'lazy'} decoding="async">`;
}
