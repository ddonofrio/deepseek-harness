---
kind: upgrade-guide
description: "Undescribed pi-ai models inherit a 100,000-token context window instead of 1,000,000 tokens."
---

# pi-ai context-window fallback

English | [中文](guide.zh.md)

## Change

For models whose context capacity is absent from both configuration and the installed catalog, `llm-pi-ai` lowers `defaultContextWindow` from 1,000,000 to 100,000 tokens. Existing custom OpenAI-compatible routes without an explicit capacity compact earlier and report the smaller window. A model entry's `contextWindow`, an installed-catalog value, and a route's configured `defaultContextWindow` still take precedence over the fallback.

## Migration

1. Check each custom endpoint's actual limit. Set `providers.<provider>.defaultContextWindow` in the `llm-pi-ai` section of `cordis.patch.yml` when every undescribed model shares one limit, or set `contextWindow` on individual `providers.<provider>.models` entries. Use `1000000` to retain the previous fallback.
2. For a llama.cpp endpoint, fetch its models again from the Models page and adopt the result to save the runtime `meta.n_ctx` value as the model's `contextWindow`.
3. Start a request with the route and confirm that the conversation context meter reports the intended capacity. See the [provider configuration reference](../../../../packages/llm/llm-pi-ai/README.md).
