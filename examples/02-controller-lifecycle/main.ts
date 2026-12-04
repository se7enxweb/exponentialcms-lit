// The controller follows its element: run on connect, abort on disconnect, run again on reconnect.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { ExponentialQueryController } from '@exponentialcms/lit';
import { mockSite, show } from '../_mock/site.js';
import { plainHost, settle } from '../_mock/host.js';

let received = 0;
const site = mockSite({
  operations: {
    // each request is numbered when it arrives and answered 30 ms later
    Slow: () => {
      const n = ++received;
      return new Promise((resolve) => setTimeout(() => resolve({ data: { n } }), 30));
    },
  },
});
const client = createClient({ url: 'https://www.example.com', fetch: site.fetch, retry: false });
const host = plainHost();
const q = new ExponentialQueryController<{ n: number }>(host, { client, document: 'query Slow { n }' });
assert.equal(host.controllers[0], q, 'the controller added itself to the host');

// 1. connect: a run starts
host.connect();
assert.equal(q.pending, true);
await new Promise((resolve) => setTimeout(resolve, 5)); // the request is on its way

// 2. the element leaves before the answer: the request is aborted, nothing is stored
host.disconnect();
assert.equal(q.pending, false);
await new Promise((resolve) => setTimeout(resolve, 50));
assert.equal(q.value === undefined, true, "the aborted run stored nothing");

// 3. it comes back: autoRun (the default) runs again with the last variables
host.connect();
await new Promise((resolve) => setTimeout(resolve, 50));
assert.equal(q.value?.n, 2, 'only the answer of the second run was stored');
assert.equal(site.requests.length, 2);

// 4. every reconnect runs again with autoRun: true (a moved element costs a request)
host.disconnect();
host.connect();
await new Promise((resolve) => setTimeout(resolve, 50));
await settle();
show('requests', site.requests.length, 'renders asked', host.updates);
assert.equal(site.requests.length, 3);
assert.ok(host.updates >= 6, 'each run asks for a render when it starts and when it ends');
