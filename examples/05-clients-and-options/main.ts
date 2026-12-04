// The default client, a client per controller, and the options of each request.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { ExponentialQueryController, getDefaultClient, setDefaultClient } from '@exponentialcms/lit';
import { mockSite, show } from '../_mock/site.js';
import { plainHost, settle } from '../_mock/host.js';

const site = mockSite({
  operations: {
    Where: (request) => ({ data: { siteaccess: { name: request.headers.get('X-Siteaccess') ?? 'host default' } } }),
  },
});
const english = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: site.fetch });

assert.equal(getDefaultClient(), undefined);
setDefaultClient(english);
assert.equal(getDefaultClient(), english);

const host = plainHost();
const byDefault = new ExponentialQueryController<{ siteaccess: { name: string } }>(host, { document: 'query Where { siteaccess { name } }' });
const german = new ExponentialQueryController<{ siteaccess: { name: string } }>(host, {
  document: 'query Where { siteaccess { name } }',
  client: english.with({ siteaccess: 'ger' }),
  requestOptions: { headers: { 'X-Front-End': 'lit' }, operationName: 'Where' },
});
host.connect();
await settle();
show(byDefault.value, german.value);
assert.equal(byDefault.value?.siteaccess.name, 'site');
assert.equal(german.value?.siteaccess.name, 'ger');
assert.equal(site.requests[1]?.headers.get('X-Front-End'), 'lit');

// the default client is read at each run: setting another one affects the next run
setDefaultClient(english.with({ siteaccess: 'fre' }));
await byDefault.run();
assert.equal(byDefault.value?.siteaccess.name, 'fre');
setDefaultClient(undefined);
