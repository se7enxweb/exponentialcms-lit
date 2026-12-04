// run() with new variables aborts the run before; a late answer to an old run never overwrites a newer one.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { ExponentialQueryController } from '@exponentialcms/lit';
import { mockSite, show } from '../_mock/site.js';
import { plainHost } from '../_mock/host.js';

// id 1 answers slowly, id 2 quickly
const site = mockSite({
  operations: {
    Node: (request) => {
      const id = Number(request.variables?.['id']);
      return new Promise((resolve) => setTimeout(() => resolve({ data: { node: { name: `Node ${id}` } } }), id === 1 ? 60 : 5));
    },
  },
});
// a fetch that ignores aborts, to show that the sequence guard alone keeps the state right
const stubborn: typeof site.fetch = (input, init) => site.fetch(input, { ...init, signal: null });
const client = createClient({ url: 'https://www.example.com', fetch: stubborn, retry: false });

const host = plainHost();
const q = new ExponentialQueryController<{ node: { name: string } | null }, { id: number }>(host, {
  client,
  document: 'query Node($id: Int) { node(id: $id) { name } }',
  autoRun: false,
});
host.connect();
assert.equal(site.requests.length, 0, 'autoRun: false waits for run()');

const first = q.run({ id: 1 });
const second = q.run({ id: 2 });
assert.equal(await second.then((d) => d?.node?.name), 'Node 2');
assert.equal(await first, undefined, 'the replaced run resolves with undefined');
await new Promise((resolve) => setTimeout(resolve, 80));
show(q.value);
assert.equal(q.value?.node?.name, 'Node 2', 'the late answer of id 1 was dropped');

// run() without variables repeats the last ones
await q.run();
assert.deepEqual(site.requests.at(-1)?.variables, { id: 2 });

// abort(): pending ends, value stays
const third = q.run({ id: 1 });
q.abort();
assert.equal(q.pending, false);
assert.equal(await third, undefined);
assert.equal(q.value?.node?.name, 'Node 2');

// autoRun: false and a disconnect during a run: the run is repeated on reconnect
void q.run({ id: 2 });
host.disconnect();
host.connect();
assert.equal(q.pending, true, 'the cut-off run started again');
