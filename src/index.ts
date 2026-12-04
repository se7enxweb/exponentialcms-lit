/**
 * @exponentialcms/lit: Lit integration for Exponential.
 *
 *   setDefaultClient(createClient({ url: 'https://www.example.com' }));
 *   query = new ExponentialQueryController(this, { document: 'query ($id: Int) { node(id: $id) { name } }', variables: { id: 2 } });
 *   render() { return html`${richText(this.query.value?.node?.body.xml)}`; }
 */
export { ExponentialQueryController, getDefaultClient, setDefaultClient } from './controller.js';
export type { ExponentialQueryControllerOptions, QueryClient, ReactiveControllerHostLike, ReactiveControllerLike } from './controller.js';
export { expImage, richText } from './templates.js';
export type { ExpImageOptions } from './templates.js';
