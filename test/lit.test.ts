import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nothing, type TemplateResult } from 'lit';
import type { ClientResult, RequestOptions } from '@exponentialcms/client';
import { ExponentialQueryController, expImage, getDefaultClient, richText, setDefaultClient, type QueryClient, type ReactiveControllerLike } from '../src/index.js';

interface Call {
  variables: Record<string, unknown> | undefined;
  signal: AbortSignal | undefined;
  resolve: (data: unknown, tags?: string[]) => void;
  reject: (error: unknown) => void;
}

function manualClient() {
  const calls: Call[] = [];
  const client = {
    execute: <TData>(_document: string, variables?: Record<string, unknown>, options?: RequestOptions) =>
      new Promise<ClientResult<TData>>((resolve, reject) => {
        calls.push({
          variables,
          signal: options?.signal,
          resolve: (data, tags = ['ez-all']) => resolve({ data: data as TData, cacheTags: tags } as ClientResult<TData>),
          reject,
        });
      }),
  } as QueryClient;
  return { client, calls };
}

/** A host like LitElement: it keeps its controllers and counts update requests. */
function fakeHost() {
  const controllers: ReactiveControllerLike[] = [];
  return {
    controllers,
    updates: 0,
    addController(c: ReactiveControllerLike) {
      controllers.push(c);
    },
    requestUpdate() {
      this.updates++;
    },
    connect() {
      controllers.forEach((c) => c.hostConnected?.());
    },
    disconnect() {
      controllers.forEach((c) => c.hostDisconnected?.());
    },
  };
}

const tick = () => new Promise((resolve) => setImmediate(resolve));

test('the controller runs on connect, aborts the run before and drops a stale answer', async () => {
  const { client, calls } = manualClient();
  const host = fakeHost();
  const q = new ExponentialQueryController<{ n: number }>(host, { client, document: 'q', variables: { id: 1 } });
  assert.equal(host.controllers[0], q, 'the controller registers itself');
  host.connect();
  assert.equal(q.pending, true);
  assert.deepEqual(calls[0]?.variables, { id: 1 });
  const second = q.run({ id: 2 });
  assert.equal(calls[0]?.signal?.aborted, true);
  calls[1]?.resolve({ n: 2 }, ['ez-all', 'c2']);
  assert.deepEqual(await second, { n: 2 });
  calls[0]?.resolve({ n: 1 });
  await tick();
  assert.deepEqual(q.value, { n: 2 });
  assert.deepEqual(q.cacheTags, ['ez-all', 'c2']);
  assert.equal(q.pending, false);
  assert.ok(host.updates >= 2, 'the host was asked to render');
});

test('disconnecting aborts; reconnecting runs again with the last variables', async () => {
  const { client, calls } = manualClient();
  const host = fakeHost();
  const q = new ExponentialQueryController(host, { client, document: 'q', variables: { id: 1 } });
  host.connect();
  void q.run({ id: 3 });
  host.disconnect();
  assert.equal(calls[1]?.signal?.aborted, true);
  assert.equal(q.pending, false);
  calls[1]?.resolve({ late: true });
  await tick();
  assert.equal(q.value, undefined, 'the answer after the disconnect is dropped');
  host.connect();
  assert.deepEqual(calls[2]?.variables, { id: 3 });
});

test('autoRun false waits for run(); errors land in error', async () => {
  const { client, calls } = manualClient();
  const host = fakeHost();
  const q = new ExponentialQueryController(host, { client, document: 'q', autoRun: false });
  host.connect();
  assert.equal(calls.length, 0);
  const run = q.run();
  calls[0]?.reject(new Error('boom'));
  assert.equal(await run, undefined);
  assert.equal((q.error as Error).message, 'boom');
  assert.equal(q.pending, false);
});

test('the default client is used when none is given; without one the run fails', async () => {
  const host = fakeHost();
  setDefaultClient(undefined);
  const q = new ExponentialQueryController(host, { document: 'q', autoRun: false });
  await q.run();
  assert.match(String(q.error), /No Exponential client/);
  const { client, calls } = manualClient();
  setDefaultClient(client);
  assert.equal(getDefaultClient(), client);
  const run = q.run({ id: 9 });
  calls[0]?.resolve({ ok: true });
  assert.deepEqual(await run, { ok: true });
  setDefaultClient(undefined);
});

/** The HTML of the unsafeHTML directive inside the template of richText(). */
function htmlOf(result: TemplateResult): string {
  const directive = result.values[0] as { values: unknown[] };
  return String(directive.values[0]);
}

test('richText inserts only the escaped output of toHtml()', () => {
  const xml = '<section><paragraph>a &lt;img src=x onerror=alert(1)&gt; <link href="javascript:alert(1)">x</link> <link node_id="5">y</link></paragraph></section>';
  const html = htmlOf(richText(xml, { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}` : undefined) }));
  assert.doesNotMatch(html, /<img/);
  assert.doesNotMatch(html, /javascript:/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.match(html, /<a href="\/node\/5">y<\/a>/);
  assert.equal(htmlOf(richText({ type: 'document', children: [{ type: 'heading', level: 1, children: [{ type: 'text', value: 'T' }] }] }, { headingOffset: 1 })), '<h2>T</h2>');
  assert.equal(htmlOf(richText(undefined)), '');
});

test('expImage binds safe attributes, or renders nothing', () => {
  const image = {
    alt: 'A cat',
    variations: [
      { alias: 'small', url: '/var/small.jpg', width: 480, height: null },
      { alias: 'large', url: 'https://cdn.example.com/large.jpg', width: 1200, height: 800 },
      { alias: 'evil', url: 'javascript:alert(1)', width: 1, height: 1 },
    ],
  };
  const t = expImage(image, 'large', { srcSetAliases: ['small', 'evil'], sizes: '100vw' });
  assert.notEqual(t, nothing);
  const result = t as TemplateResult;
  assert.match(result.strings.join('|'), /<img src=\|/);
  assert.deepEqual(result.values, ['https://cdn.example.com/large.jpg', 'A cat', 1200, 800, '/var/small.jpg 480w', '100vw', 'lazy']);
  const small = expImage(image, 'small', { alt: 'x', loading: 'eager' }) as TemplateResult;
  assert.deepEqual(small.values, ['/var/small.jpg', 'A cat', 480, nothing, nothing, nothing, 'eager']);
  assert.equal(expImage(image, 'evil'), nothing);
  assert.equal(expImage(null, 'large'), nothing);
});

test('autoRun false: a run cut off by a disconnect runs again on reconnect, a finished one does not', async () => {
  const { client, calls } = manualClient();
  const host = fakeHost();
  const q = new ExponentialQueryController(host, { client, document: 'q', autoRun: false });
  host.connect();
  void q.run({ id: 7 });
  host.disconnect();
  assert.equal(calls[0]?.signal?.aborted, true);
  host.connect();
  assert.equal(calls.length, 2, 'the aborted run is run again');
  assert.deepEqual(calls[1]?.variables, { id: 7 });
  calls[1]?.resolve({ ok: true });
  await tick();
  host.disconnect();
  host.connect();
  assert.equal(calls.length, 2, 'a finished run is not repeated');
});
