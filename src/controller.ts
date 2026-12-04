/**
 * ExponentialQueryController: a Lit reactive controller that runs a query for its element. The element re-renders when
 * the answer arrives; a newer run() aborts the one before, and an answer that arrives late is dropped. When the element
 * leaves the page the request is aborted. The host type is structural, so the controller works with any
 * ReactiveControllerHost (LitElement, a hand-written host).
 */

import type { ExponentialClient, RequestOptions, TypedDocument } from '@exponentialcms/client';

/**
 * What the controller uses of a client: `execute()`, which returns the data with its cache tags. Any
 * `ExponentialClient` is one; so is a stand-in in a test.
 *
 * @example
 * ```ts
 * import { createClient } from '@exponentialcms/client';
 * import type { QueryClient } from '@exponentialcms/lit';
 *
 * const site: QueryClient = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
 * ```
 */
export type QueryClient = Pick<ExponentialClient, 'execute'>;

/**
 * A reactive controller as Lit calls it: `hostConnected()` when the element enters the page,
 * `hostDisconnected()` when it leaves. `ExponentialQueryController` is one.
 *
 * @example
 * ```ts
 * import type { ReactiveControllerLike } from '@exponentialcms/lit';
 *
 * const logger: ReactiveControllerLike = {
 *   hostConnected: () => console.log('connected'),
 *   hostDisconnected: () => console.log('disconnected'),
 * };
 * ```
 */
export interface ReactiveControllerLike {
  hostConnected?(): void;
  hostDisconnected?(): void;
}

/**
 * What the controller needs of its host: `addController()` and `requestUpdate()`. Every
 * `LitElement` (any `ReactiveControllerHost`) is one, and so is a small object of your own, in tests or outside Lit.
 *
 * @example
 * ```ts
 * import { ExponentialQueryController, type ReactiveControllerHostLike, type ReactiveControllerLike } from '@exponentialcms/lit';
 *
 * const controllers: ReactiveControllerLike[] = [];
 * const plainHost: ReactiveControllerHostLike = {
 *   addController: (c) => void controllers.push(c),
 *   requestUpdate: () => console.log('render again'),
 * };
 * const query = new ExponentialQueryController(plainHost, { client, document: '{ siteaccess { name } }' });
 * controllers.forEach((c) => c.hostConnected?.()); // runs the query
 * ```
 */
export interface ReactiveControllerHostLike {
  addController(controller: ReactiveControllerLike): void;
  requestUpdate(): void;
}

let defaultClient: QueryClient | undefined;

/**
 * Sets the client of every controller that is not given one (`options.client`). Call it once, before
 * the first element connects; `undefined` clears it. In the browser use an anonymous client, or one that signs in as the
 * visitor: an API key in a bundle is public.
 *
 * @param client - The client, or `undefined`.
 *
 * @example
 * ```ts
 * import { createClient } from '@exponentialcms/client';
 * import { setDefaultClient } from '@exponentialcms/lit';
 *
 * setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));
 * ```
 */
export function setDefaultClient(client: QueryClient | undefined): void {
  defaultClient = client;
}

/**
 * The client set with {@link setDefaultClient}, or `undefined`.
 *
 * @example
 * ```ts
 * import { getDefaultClient } from '@exponentialcms/lit';
 *
 * if (!getDefaultClient()) console.warn('call setDefaultClient() before the first element connects');
 * ```
 */
export function getDefaultClient(): QueryClient | undefined {
  return defaultClient;
}

/**
 * The options of {@link ExponentialQueryController}: the query, its first variables,
 * the client, whether it runs on connect, and the options of each request.
 *
 * @example
 * ```ts
 * import type { ExponentialQueryControllerOptions } from '@exponentialcms/lit';
 *
 * const options: ExponentialQueryControllerOptions<{ node: { name: string } | null }, { id: number }> = {
 *   document: 'query ($id: Int) { node(id: $id) { name } }',
 *   variables: { id: 2 },
 *   client,
 *   autoRun: true,
 *   requestOptions: { headers: { 'X-Front-End': 'lit' } },
 * };
 * ```
 */
export interface ExponentialQueryControllerOptions<TData, TVariables> {
  document: TypedDocument<TData, TVariables> | string;
  /** The variables of the first run (and of every run on reconnect). */
  variables?: TVariables;
  /** The client (default: setDefaultClient()). */
  client?: QueryClient;
  /**
   * Run when the host connects, and again when it reconnects (default true). With false, only a run that a
   * disconnect aborted is run again on reconnect, with its variables.
   */
  autoRun?: boolean;
  /** Options of each request (headers, operationName ...); the signal is the controller's own. */
  requestOptions?: Omit<RequestOptions, 'signal'>;
}

/**
 * A Lit reactive controller that runs a query for its element. It runs when the element
 * connects (unless `autoRun: false`), aborts the request when the element leaves the page, and runs again on reconnect.
 * `run(variables)` aborts the run before it, and an answer that arrives late is dropped, so a stale answer never
 * overwrites a newer one. Every change of `value`, `error`, `pending` and `cacheTags` asks the host to render.
 *
 * The host type is structural: any `ReactiveControllerHost` works, `LitElement` included.
 *
 * @example
 * ```ts
 * import { LitElement, html, type PropertyValues } from 'lit';
 * import { ExponentialQueryController } from '@exponentialcms/lit';
 *
 * class NewsItem extends LitElement {
 *   static override properties = { nodeId: { type: Number, attribute: 'node-id' } };
 *   declare nodeId: number;
 *   private query = new ExponentialQueryController<{ node: { name: string } | null }, { id: number }>(this, {
 *     document: 'query ($id: Int) { node(id: $id) { name } }',
 *     autoRun: false,
 *   });
 *   override willUpdate(changed: PropertyValues<this>) {
 *     if (changed.has('nodeId')) void this.query.run({ id: this.nodeId });
 *   }
 *   override render() {
 *     if (this.query.error) return html`<p>Could not load.</p>`;
 *     return this.query.pending && !this.query.value ? html`<p>Loading</p>` : html`<h2>${this.query.value?.node?.name}</h2>`;
 *   }
 * }
 * customElements.define('news-item', NewsItem);
 * ```
 */
export class ExponentialQueryController<TData = unknown, TVariables extends Record<string, unknown> = Record<string, unknown>> implements ReactiveControllerLike {
  /** The data of the latest answer (kept while the next one loads). */
  value: TData | undefined = undefined;
  /** The error of the latest run, or undefined. */
  error: unknown = undefined;
  /** A request is on its way. */
  pending = false;
  /** The purge tags of the latest answer. */
  cacheTags: string[] = [];

  private readonly host: ReactiveControllerHostLike;
  private readonly options: ExponentialQueryControllerOptions<TData, TVariables>;
  private variables: TVariables | undefined;
  private controller: AbortController | null = null;
  private sequence = 0;
  /** A run was on its way when the host disconnected. */
  private interrupted = false;

  constructor(host: ReactiveControllerHostLike, options: ExponentialQueryControllerOptions<TData, TVariables>) {
    this.host = host;
    this.options = options;
    this.variables = options.variables;
    host.addController(this);
  }

  hostConnected(): void {
    const interrupted = this.interrupted;
    this.interrupted = false;
    // autoRun: every connect runs; otherwise only a run that a disconnect cut off is run again
    if (this.options.autoRun !== false || interrupted) {
      void this.run(this.variables);
    }
  }

  hostDisconnected(): void {
    if (this.pending) {
      this.interrupted = true;
    }
    this.abort();
  }

  /** Aborts the request on its way; its answer is dropped. */
  abort(): void {
    this.sequence++;
    this.controller?.abort();
    this.controller = null;
    if (this.pending) {
      this.pending = false;
      this.host.requestUpdate();
    }
  }

  /**
   * Runs the query with these variables (default: the variables of the last run) and asks the host to render. Resolves
   * with the data of this run, or undefined when it failed or a newer run replaced it.
   */
  async run(variables: TVariables | undefined = this.variables): Promise<TData | undefined> {
    const client = this.options.client ?? defaultClient;
    this.variables = variables;
    this.controller?.abort();
    const own = new AbortController();
    this.controller = own;
    const id = ++this.sequence;
    this.pending = true;
    this.error = undefined;
    this.host.requestUpdate();
    try {
      if (!client) {
        throw new Error('No Exponential client: pass options.client or call setDefaultClient(client)');
      }
      const result = await client.execute<TData, TVariables>(this.options.document, variables, { ...this.options.requestOptions, signal: own.signal });
      if (id !== this.sequence) {
        return undefined;
      }
      this.value = result.data;
      this.cacheTags = result.cacheTags;
      return result.data;
    } catch (failure) {
      if (id === this.sequence) {
        this.error = failure;
      }
      return undefined;
    } finally {
      if (id === this.sequence) {
        this.pending = false;
        this.controller = null;
        this.host.requestUpdate();
      }
    }
  }
}
