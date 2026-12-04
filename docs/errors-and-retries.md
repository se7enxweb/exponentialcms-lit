# Errors and retries

**What this is.** What ends up in `controller.error`, what the client already retries before that, what the templates
throw, and how to show each case. **When to use it.** Writing the error states of your elements.

Quick example:

```ts
import { html } from 'lit';
import { ExponentialError, ExponentialGraphQLError } from '@exponentialcms/client';
import type { ExponentialQueryController } from '@exponentialcms/lit';

function errorView(q: ExponentialQueryController) {
  const e = q.error;
  if (!e) return null;
  if (e instanceof ExponentialGraphQLError && e.hasCode('FORBIDDEN')) return html`<p>Please sign in.</p>`;
  if (e instanceof ExponentialError && (e.kind === 'network' || e.kind === 'timeout')) return html`<p>Offline? <button @click=${() => q.run()}>Try again</button></p>`;
  return html`<p>Something went wrong.</p>`;
}
```

## What can be in `error`

| Value | When | Show |
|---|---|---|
| `Error('No Exponential client: ...')` | no `options.client` and no default client | a setup bug: fix it, do not show it |
| `ExponentialGraphQLError` | the answer has `errors` (and `allowPartial` is off) | by `codes`: `FORBIDDEN` (sign in), `BAD_USER_INPUT` (a bad variable), `VALIDATION` (a deploy problem) |
| `ExponentialRateLimitError` | 429 and the wait was longer than the client's `maxDelayMs` | "busy, try later"; `retryAfterMs` says when |
| `ExponentialShieldChallengeError` | the site's request shield wants a browser check | the site must exempt `/api/**` |
| `ExponentialHttpError` | another status without a GraphQL body (a proxy error page) | "unavailable" |
| `ExponentialNetworkError`, `ExponentialTimeoutError` | no answer | "offline", with a retry button |
| `ExponentialInvalidResponseError` | the address does not reach the API | a setup bug |
| anything else | a `fetch` or client of your own threw it | as you see fit |

**Never `ExponentialAbortError`.** Aborts come from the controller itself (a newer run, `abort()`, a disconnect); the
aborted run is no longer the latest, so its failure is dropped.

**Not an error: `null`.** A node the visitor may not read, or that does not exist, is `null` in `value`, not an
error. Show "not found" for `value?.node === null`.

## What the client already retried

Before anything reaches `error`, the client retried the query: network errors, timeouts, 502/503/504, and 429 with a
short `Retry-After`, with backoff (3 attempts by default). The controller adds no retries. Change them on the client:

```ts
import { createClient } from '@exponentialcms/client';

const patient = createClient({ url: 'https://www.example.com', retry: { attempts: 5, maxDelayMs: 5_000 }, timeoutMs: 10_000 });
```

## A retry button

`run()` with no argument runs again with the last variables:

```ts
import { html } from 'lit';
import type { ExponentialQueryController } from '@exponentialcms/lit';

declare const q: ExponentialQueryController;
const retry = html`<button @click=${() => q.run()} ?disabled=${q.pending}>Try again</button>`;
```

## Partial answers

With `requestOptions: { allowPartial: true }` an answer with errors is not an error: `value` holds what the server
could answer. The controller does not expose the answer's `errors`; when you need them, call `client.execute()`
yourself.

## Errors of the templates

| Call | Throws |
|---|---|
| `richText(xml)` with malformed XML | `XmlParseError`, while the template is built (see [templates.md](templates.md)) |
| `expImage(...)` | nothing: unsafe or missing images render `nothing` |

## Error message languages

Server messages follow the client's `acceptLanguage`; the codes never change. Show your own translated text by code;
see [i18n.md](i18n.md).
