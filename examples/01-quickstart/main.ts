// The quick start: a default client, a query controller on its host, and the rich text of the answer as a template.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { ExponentialQueryController, richText, setDefaultClient } from '@exponentialcms/lit';
import { mockSite, show } from '../_mock/site.js';
import { plainHost, settle } from '../_mock/host.js';

const site = mockSite({
  operations: {
    Article: (request) => ({
      data: { node: { name: 'Ten minutes of mobility', body: { xml: '<section><paragraph>Move <emphasize>every</emphasize> hour.</paragraph></section>' }, id: request.variables?.['id'] } },
      cacheTags: ['ez-all', 'c312', 'l868'],
    }),
  },
});
// In an app: createClient({ url: 'https://www.example.com', siteaccess: 'site' }), without the mock's fetch.
setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: site.fetch }));

// In an app the host is your LitElement (`this`); here a plain host stands in for it.
const host = plainHost();
const article = new ExponentialQueryController<{ node: { name: string; body: { xml: string } } | null }, { id: number }>(host, {
  document: 'query Article($id: Int) { node(id: $id) { name ... on ng_article { body { xml } } } }',
  variables: { id: 868 },
});

host.connect(); // the element enters the page: the query runs
assert.equal(article.pending, true);
await settle();

assert.equal(article.pending, false);
assert.equal(article.value?.node?.name, 'Ten minutes of mobility');
assert.deepEqual(article.cacheTags, ['ez-all', 'c312', 'l868']);
assert.equal(site.requests[0]?.headers.get('X-Siteaccess'), 'site');

const body = richText(article.value?.node?.body.xml);
const html = String((body.values[0] as { values: unknown[] }).values[0]);
show(html);
assert.equal(html, '<p>Move <em>every</em> hour.</p>');
setDefaultClient(undefined);
