/**
 * ExponentialQueryController: a Lit reactive controller that runs a query for its element. The element re-renders when
 * the answer arrives; a newer run() aborts the one before, and an answer that arrives late is dropped. When the element
 * leaves the page the request is aborted. The host type is structural, so the controller works with any
 * ReactiveControllerHost (LitElement, a hand-written host).
 */

import type { ExponentialClient, RequestOptions, TypedDocument } from '@exponentialcms/client';

/** What the controller uses of a client: execute() (the answer with its cache tags). */
export type QueryClient = Pick<ExponentialClient, 'execute'>;

/** A reactive controller as Lit calls it. */
export interface ReactiveControllerLike {
  hostConnected?(): void;
  hostDisconnected?(): void;
}

/** What the controller needs of its host (LitElement is one). */
export interface ReactiveControllerHostLike {
  addController(controller: ReactiveControllerLike): void;
  requestUpdate(): void;
}

let defaultClient: QueryClient | undefined;

/**
 * The client of every controller that is not given one.
 *
 *   setDefaultClient(createClient({ url: 'https://www.example.com' }));
 *
 * In the browser, use an anonymous client (or one that signs in as the visitor): an API key in a bundle is public.
 */
export function setDefaultClient(client: QueryClient | undefined): void {
  defaultClient = client;
}

/**
 * The client of setDefaultClient(), or undefined.
 *
 *   const client = getDefaultClient();
 */
export function getDefaultClient(): QueryClient | undefined {
  return defaultClient;
}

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
 * A query of an element.
 *
 *   class NewsItem extends LitElement {
 *     static properties = { nodeId: { type: Number, attribute: 'node-id' } };
 *     private query = new ExponentialQueryController<{ node: { name: string } | null }>(this, {
 *       document: 'query ($id: Int) { node(id: $id) { name } }',
 *       autoRun: false,
 *     });
 *     willUpdate(changed) { if (changed.has('nodeId')) this.query.run({ id: this.nodeId }); }
 *     render() { return this.query.pending ? html`...` : html`<h2>${this.query.value?.node?.name}</h2>`; }
 *   }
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
