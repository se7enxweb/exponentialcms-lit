// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with these files). Each stands for something your own application has.
import type { ExponentialClient, ImageValueLike } from '@exponentialcms/client';
import type { ReactiveControllerHost } from 'lit';

declare global {
  /** A client of your site, as `createClient({ url, siteaccess })` makes it. */
  const client: ExponentialClient;
  /** The element (or other reactive controller host) a controller belongs to: `this` inside a LitElement. */
  const host: ReactiveControllerHost;
  /** The Web Request a route of your server received. */
  const request: Request;
  /** The fields of an article the README's quick start asks for. */
  interface Article {
    name: string;
    body: { xml: string };
    image: ImageValueLike | null;
  }
}

export {};
