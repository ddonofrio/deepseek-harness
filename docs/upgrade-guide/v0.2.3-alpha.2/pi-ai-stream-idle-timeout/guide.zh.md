---
kind: upgrade-guide
description: "pi-ai 流空闲截止时间现在使用 STREAM_IDLE_TIMEOUT，并在 agent loop 中无限自动重试。"
---
# pi-ai 空闲超时会自动重试

English | [中文](guide.md)

## 变更

pi-ai 流超过空闲截止时间时，之前会以 `TIMEOUT` 失败，现在改为持久 code `STREAM_IDLE_TIMEOUT`。挂载 `dsh-llm-retry` 后，agent loop 会取消该流并无限重试，即使提供方使用 normal retry mode 也是如此。Host 会记录每次计划重试的日志，聊天会显示失败原因和重试编号。取消和关闭 Host 会停止重试。

## 迁移

1. 更新将 pi-ai 空闲失败匹配为 `TIMEOUT` 的消费方，同时处理 `STREAM_IDLE_TIMEOUT`。不需要更改提供方配置。
2. 挂载 `dsh-llm-retry` 后运行正常的 agent loop 流程，确认空闲超时会安排新请求，并在聊天中显示其重试编号。
