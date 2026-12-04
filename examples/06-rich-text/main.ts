// richText(): stored XML or a parsed tree as a template; links, embeds, headings, empty and malformed input.
import assert from 'node:assert/strict';
import type { TemplateResult } from 'lit';
import { escapeHtml, parseRichText, XmlParseError } from '@exponentialcms/richtext';
import { richText } from '@exponentialcms/lit';
import { show } from '../_mock/site.js';

/** The HTML the unsafeHTML directive of richText() inserts. */
const htmlOf = (t: TemplateResult): string => String((t.values[0] as { values: unknown[] }).values[0]);

const xml =
  '<section><section><header>Warm up</header><paragraph>See <link node_id="868">the routine</link> and ' +
  '<link href="javascript:alert(1)">this</link>. &lt;script&gt; stays text.</paragraph>' +
  '<paragraph><embed object_id="59340" view="embed"/></paragraph></section></section>';

const html = htmlOf(
  richText(xml, {
    resolveLink: (link) => (link.nodeId ? `/node/${link.nodeId}` : undefined),
    renderEmbed: (embed) => (embed.objectId ? `<exp-embed object-id="${escapeHtml(String(embed.objectId))}"></exp-embed>` : null),
    headingOffset: 1,
  }),
);
show(html);
assert.match(html, /<h2>Warm up<\/h2>/, 'headingOffset 1: h1 becomes h2');
assert.match(html, /<a href="\/node\/868">the routine<\/a>/);
assert.doesNotMatch(html, /javascript:/, 'unsafe links lose their address');
assert.match(html, /&lt;script&gt; stays text/);
assert.match(html, /<exp-embed object-id="59340"><\/exp-embed>/);

// a parsed tree works too (parse once, render often)
const tree = parseRichText('<section><paragraph>Once</paragraph></section>');
assert.equal(htmlOf(richText(tree)), '<p>Once</p>');

// nothing renders nothing
assert.equal(htmlOf(richText(null)), '');
assert.equal(htmlOf(richText(undefined)), '');
assert.equal(htmlOf(richText('  ')), '');

// malformed XML throws while the template is built: parse in a try where the input may be broken
assert.throws(() => richText('<section><paragraph>open'), XmlParseError);
