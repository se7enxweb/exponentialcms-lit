# Authentication

**What this is.** Who the requests of your Lit elements run as, and how to sign them in. The package itself does no
signing in: the client you give the controller does. **When to use it.** Before an element reads anything the role
*Anonymous* may not read.

Quick example, an anonymous default client (the right choice for public elements):

```ts
import { createClient } from '@exponentialcms/client';
import { setDefaultClient } from '@exponentialcms/lit';

setDefaultClient(createClient({ url: 'https://www.example.com', siteaccess: 'site' }));
```

## Elements run in the browser

Everything your element's code holds, any visitor can read. That decides the choices:

| Credential | In a Lit element? | Use it for |
|---|---|---|
| none (anonymous) | yes, the default | public content: what the role *Anonymous* may read |
| a **public read key** (`exp:graphql:keys --create --public --scope=graphql:read --key-siteaccess=site`) | yes | public content above the anonymous per-address rate limit; read-only, named siteaccesses only |
| a visitor's **OAuth token** (`bearerToken()`) | yes, the visitor's own | content for signed-in visitors, with their own policies |
| a **personal API key** (`apiKey()`) | **never** | servers, build steps, CI only |

## A signed-in visitor

```ts
import { bearerToken, createClient } from '@exponentialcms/client';
import { setDefaultClient } from '@exponentialcms/lit';

declare function currentAccessToken(): string;
declare function refreshAccessToken(): Promise<boolean>;

setDefaultClient(createClient({
  url: 'https://www.example.com',
  auth: bearerToken(() => currentAccessToken(), () => refreshAccessToken()),
}));
```

The token function is called before every request, so a refreshed token is used at once. After a 401 the client calls
the refresh function once and sends the request again.

When the visitor signs out, set a new default client (anonymous) and call `run()` on the controllers that show
personal data, or reload the page. Controllers read the default client at each run.

## One element with other credentials

```ts
import { bearerToken } from '@exponentialcms/client';
import { ExponentialQueryController } from '@exponentialcms/lit';

declare const visitorToken: string;
new ExponentialQueryController(host, {
  client: client.with({ auth: bearerToken(visitorToken) }),
  document: '{ currentUser { name } }',
});
```

## What the server checks

| Request | Result |
|---|---|
| no credentials | runs as *Anonymous*; content it may not read is `null` or left out of lists |
| a wrong or expired token | `401`; never a silent fall-back to anonymous |
| a key limited to other siteaccesses | refused |
| any mutation without credentials | `FORBIDDEN` |

Background: [exponential-background.md](exponential-background.md#signing-in-anonymous-keys-tokens). The client's
own documentation covers every strategy in depth.
