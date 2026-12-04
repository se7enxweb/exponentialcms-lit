// What lands in `error`, and that `value` keeps the last good data.
import assert from 'node:assert/strict';
import { createClient, ExponentialGraphQLError, ExponentialHttpError } from '@exponentialcms/client';
import { ExponentialQueryController, setDefaultClient } from '@exponentialcms/lit';
import { mockSite, show } from '../_mock/site.js';
import { plainHost } from '../_mock/host.js';

let mode: 'ok' | 'forbidden' | 'down' | 'null' = 'ok';
const site = mockSite({
  operations: {
    Page: () => {
      if (mode === 'forbidden') return { data: { node: null }, errors: [{ message: 'Not allowed', path: ['node'], extensions: { code: 'FORBIDDEN' } }] };
      if (mode === 'down') return { status: 503, text: 'Service Unavailable' };
      if (mode === 'null') return { data: { node: null } };
      return { data: { node: { name: 'About us' } } };
    },
  },
});
const client = createClient({ url: 'https://www.example.com', fetch: site.fetch, retry: false });
const host = plainHost();
const q = new ExponentialQueryController<{ node: { name: string } | null }>(host, { client, document: 'query Page { node(urlAlias: "about") { name } }', autoRun: false });

await q.run();
assert.equal(q.value?.node?.name, 'About us');

mode = 'forbidden';
assert.equal(await q.run(), undefined);
assert.ok(q.error instanceof ExponentialGraphQLError && q.error.hasCode('FORBIDDEN'));
assert.equal(q.value?.node?.name, 'About us', 'the last good data stays');

mode = 'down';
await q.run();
assert.ok(q.error instanceof ExponentialHttpError && q.error.status === 503);

mode = 'null';
await q.run();
assert.equal(q.error, undefined, 'a new run clears the error');
assert.equal(q.value?.node, null, 'not found is null data, not an error');

// allowPartial: errors no longer fail the run; value holds what could be answered
mode = 'forbidden';
const partial = new ExponentialQueryController<{ node: { name: string } | null }>(host, {
  client,
  document: 'query Page { node(urlAlias: "about") { name } }',
  autoRun: false,
  requestOptions: { allowPartial: true },
});
await partial.run();
assert.equal(partial.error, undefined);
assert.equal(partial.value?.node, null);

// no client at all
setDefaultClient(undefined);
const orphan = new ExponentialQueryController(host, { document: 'query Page { x }', autoRun: false });
await orphan.run();
show(String(orphan.error));
assert.match(String(orphan.error), /No Exponential client/);
