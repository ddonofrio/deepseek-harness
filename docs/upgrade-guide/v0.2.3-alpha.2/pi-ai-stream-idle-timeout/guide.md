---
kind: upgrade-guide
description: "pi-ai stream idle deadlines now use STREAM_IDLE_TIMEOUT and retry indefinitely in the agent loop."
---
# pi-ai idle timeouts retry automatically

English | [中文](guide.zh.md)

## Change

A pi-ai stream that exceeds its idle deadline previously failed with `TIMEOUT`. It now fails with the persisted code `STREAM_IDLE_TIMEOUT`. With `dsh-llm-retry` mounted, the agent loop cancels that stream and retries without an attempt limit, even when the provider uses normal retry mode. The Host logs each scheduled retry, and the chat shows the failure reason and retry number. Cancellation and Host shutdown stop retries.

## Migration

1. Update consumers that match pi-ai idle failures on `TIMEOUT` to handle `STREAM_IDLE_TIMEOUT` as well. No provider configuration change is required.
2. Run the normal agent-loop flow with `dsh-llm-retry` mounted and confirm an idle timeout schedules another request and appears in the chat with its retry number.
