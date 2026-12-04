// The structural types: any host with addController/requestUpdate, any client with execute(), typed options.
import assert from 'node:assert/strict';
import type { ClientResult } from '@exponentialcms/client';
import {
  ExponentialQueryController,
  type ExpImageOptions,
  type ExponentialQueryControllerOptions,
  type QueryClient,
  type ReactiveControllerHostLike,
  type ReactiveControllerLike,
} from '@exponentialcms/lit';
import { show } from '../_mock/site.js';

// a client stand-in: anything with execute() (a cache in front of the real client, a test double ...)
const answers: Record<string, unknown> = { '{ greeting }': { greeting: 'hello' } };
const stub: QueryClient = {
  execute: async <TData>(document: string) => ({ data: answers[document] as TData, cacheTags: ['ez-all'] }) as unknown as ClientResult<TData>,
} as QueryClient;

// a host that is not a LitElement: a small view model
const controllers: ReactiveControllerLike[] = [];
const renders: string[] = [];
const viewModel: ReactiveControllerHostLike = {
  addController: (c) => void controllers.push(c),
  requestUpdate: () => void renders.push('render'),
};

const options: ExponentialQueryControllerOptions<{ greeting: string }, Record<string, never>> = { client: stub, document: '{ greeting }' };
const q = new ExponentialQueryController(viewModel, options);
controllers.forEach((c) => c.hostConnected?.());
await new Promise((resolve) => setTimeout(resolve, 1));
show(q.value, renders.length);
assert.equal(q.value?.greeting, 'hello');
assert.deepEqual(q.cacheTags, ['ez-all']);
assert.equal(renders.length, 2);

// typed template options, shared between components
const card: ExpImageOptions = { srcSetAliases: ['i480', 'i1200'], sizes: '(min-width: 60em) 33vw, 100vw' };
assert.equal(card.loading, undefined, 'lazy unless set');
