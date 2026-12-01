---
kind: upgrade-guide
description: "DeepSeek account sign-in and every DeepSeek Platform feature are removed; DeepSeek models and web providers authenticate with an API key only."
---

# DeepSeek account sign-in is removed

## Change

Through v0.2.3-alpha.2, DeepSeek Harness could sign in to a DeepSeek account through the browser, store the account grant, bill model and web requests to that account, and show its balance, top-up, usage, and notices. The next release removes all of it:

- the `@deepseek-ai/dsh-deepseek-account`, `@deepseek-ai/dsh-llm-deepseek-account`, `@deepseek-ai/dsh-client-ui-settings-account`, and `@deepseek-ai/dsh-client-ui-account-notifications` packages, with the `deepseek-account` model route and the `ctx.deepseekAccount` service;
- the `account` Remote namespace, its events, and `session/initializeDefaultModel`;
- the `searchBilling` and `fetchBilling` keys of `web-deepseek-api`;
- the Desktop sign-in, embedded Platform view, and onboarding pages, and the sidebar account menu.

`ctx.deepseekAuth` remains and releases only the DeepSeek API key, so `DeepSeekAuthKind` is `'api-key'`. Users who relied on the account sign-in, and compositions or plugins that name the removed packages, keys, or Remote methods, are affected.

## Migration

1. Save a DeepSeek API key in **Settings → Models**, or set it in the launch environment. Without a key, DeepSeek models and the DeepSeek Search and Fetch providers are unavailable.
2. Remove `deepseek-account`, `llm-deepseek-account`, `ui-settings-account`, and `ui-account-notifications` entries from your `cordis.yml` and `cordis.patch.yml` files, and drop the removed packages from plugin dependencies.
3. Remove `searchBilling` and `fetchBilling` under `web-deepseek-api`. Stored values are ignored, so this step only tidies the file.
4. Replace calls to `account/*` Remote methods and `session/initializeDefaultModel` with the `llm` and `settings` APIs, and pass only `'api-key'` in the `accepts` of a `ctx.deepseekAuth` request.
5. Confirm the migration: `dsh` starts without plugin-load errors and a DeepSeek model answers a prompt.
