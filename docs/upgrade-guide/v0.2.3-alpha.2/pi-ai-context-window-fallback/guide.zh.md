---
kind: upgrade-guide
description: "未描述的 pi-ai 模型继承 100,000 token 上下文窗口，而非 1,000,000 token。"
---

# pi-ai 上下文窗口回退

[English](guide.md) | 中文

## 变更

对于配置和已安装目录均未提供上下文容量的模型，`llm-pi-ai` 将 `defaultContextWindow` 从 1,000,000 token 降为 100,000 token。没有显式容量的现有自定义 OpenAI 兼容路由会更早压缩，并报告更小的窗口。模型条目的 `contextWindow`、已安装目录中的值以及路由配置的 `defaultContextWindow` 仍优先于该回退值。

## 迁移

1. 检查每个自定义端点的实际限制。当所有未描述模型共享一个限制时，在 `cordis.patch.yml` 的 `llm-pi-ai` 部分设置 `providers.<provider>.defaultContextWindow`；否则在各个 `providers.<provider>.models` 条目上设置 `contextWindow`。设置为 `1000000` 可保留先前的回退值。
2. 对于 llama.cpp 端点，在模型页面重新获取模型并采纳结果，将运行时 `meta.n_ctx` 值保存为模型的 `contextWindow`。
3. 使用该路由发起请求，并确认对话上下文计量器报告预期容量。参阅[提供方配置参考](../../../../packages/llm/llm-pi-ai/README.zh.md)。
