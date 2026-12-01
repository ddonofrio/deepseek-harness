# Agent Note: Removal of the DeepSeek account and Platform features

Status: implemented

## Problem

DeepSeek Harness signed users in to a DeepSeek account through the browser and built product surfaces on that sign-in: an account model route billed to the account, account billing for the DeepSeek Search and Fetch APIs, balance, top-up, and usage pages, an embedded DeepSeek Platform view in Desktop, bonus and account notices, Desktop onboarding, and analytics identity derived from the account. The product no longer offers DeepSeek account access. Keeping the sign-in meant keeping a second credential kind, its revocation paths, a Platform session in Desktop, and an account-only model catalog in every composition, all for a path users can no longer take.

## Decision

The DeepSeek API key is the only credential for DeepSeek APIs. The following are removed from production code, configuration, and wire formats:

- the `dsh-deepseek-account`, `dsh-llm-deepseek-account`, `dsh-client-ui-settings-account`, and `dsh-client-ui-account-notifications` packages, with `ctx.deepseekAccount`, the `deepseek-account` model route, the `account` Remote namespace and its events, and `session/initializeDefaultModel`;
- the `searchBilling` and `fetchBilling` keys of `web-deepseek-api`;
- the Desktop sign-in welcome pages, the embedded Platform view and its preload, and the Desktop Host Platform session.

[`ctx.deepseekAuth`](../../../../docs/subsystems/deepseek-auth.md) remains the single request-authentication service. `DeepSeekAuthKind` is `'api-key'`; `auto` billing resolves to the API key. The service still binds the key to its deployment and releases headers only for destinations under that deployment's origin, so the [request authentication decision](2026-11-10-deepseek-request-authentication.md) holds for the remaining kind.

The [official model listing](2026-10-22-deepseek-official-model-listing.md) of `llm-deepseek-api-key` keeps the version gate, merging, and badges that it previously documented by reference to the account route; its README now states those rules directly.

The Desktop welcome window asks only for an API key. Desktop analytics follow the product-analytics policy through a Host stream instead of the account watch, and analytics events carry no `device_id` or `user_id`. The sidebar account menu is replaced by the built-in Settings button.

`dsh-llm` keeps the `ACCOUNT_*` error codes so persisted Sessions that recorded them still decode. Stored `searchBilling` and `fetchBilling` values are ignored on load. `dsh-deepseek-chat-import` is unrelated to the sign-in and stays.

## Alternatives considered

**Hide the sign-in behind a disabled flag.** The account packages would stay built, tested, and loaded into every composition, and the second credential kind would keep shaping `ctx.deepseekAuth`, web providers, and Desktop. A disabled path nobody can use is cost without benefit.

**Keep the account packages but drop them from the shipped bundles.** Third-party compositions could still mount an account route whose service no longer exists, and the Remote and analytics contracts would keep account fields with no producer.

**Remove `ctx.deepseekAuth` with the account.** With one credential kind each consumer could read the key itself, but the deployment binding and origin check are the reason the service exists; keeping it leaves every consumer on one path if another credential kind returns.

## Consequences

Users who signed in must save an API key; the [upgrade guide](../../../../docs/upgrade-guide/v0.2.3-alpha.2/deepseek-account-removal/guide.md) lists the steps. The product gives up account billing, the in-app balance and top-up views, the support-form entry in the account menu, and the Desktop onboarding introduction. Request authentication, web providers, and Desktop lose their revocation and sign-out paths, which simplifies their failure handling to a missing or rejected key.

Reintroducing an account would add a second `DeepSeekAuthKind` and a provider that releases its credential to `ctx.deepseekAuth`; the earlier [account sign-in decision](2026-09-14-deepseek-account-login.md) records how that worked.
