/**
 * A plain reactive controller host for the examples: what a LitElement is to its controllers, without a DOM. It keeps
 * its controllers, counts update requests, and can connect and disconnect like an element entering and leaving the
 * page.
 */
import type { ReactiveControllerHostLike, ReactiveControllerLike } from '@exponentialcms/lit';

export interface PlainHost extends ReactiveControllerHostLike {
  controllers: ReactiveControllerLike[];
  updates: number;
  connect(): void;
  disconnect(): void;
}

export function plainHost(): PlainHost {
  const host: PlainHost = {
    controllers: [],
    updates: 0,
    addController(controller) {
      host.controllers.push(controller);
    },
    requestUpdate() {
      host.updates++;
    },
    connect() {
      host.controllers.forEach((c) => c.hostConnected?.());
    },
    disconnect() {
      host.controllers.forEach((c) => c.hostDisconnected?.());
    },
  };
  return host;
}

/** Waits until pending promises (an answer of the mock) have settled. */
export const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));
