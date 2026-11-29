---
kind: upgrade-guide
description: "压缩触发阈值按完整模型窗口计算，并移除 headroomTokens 设置。"
---

# 自动压缩阈值

[English](guide.md) | 中文

## 变更

`compaction-basic` 按完整上下文窗口计算触发阈值，取代固定预留。默认阈值为 75%。摘要请求使用单独的输出上限，默认为 8,192 tokens。

## 迁移

1. 从 `cordis.yml` 和配置档补丁中的 `compaction-basic` 条目及其各个 `modelPolicies` 中移除 `headroomTokens`。如果曾使用该值作为摘要输出上限，请在同一级显式设置 `maxTokens`。
2. 在 Web 或桌面应用中打开上下文用量面板，移动阈值标记，再选择**应用**。若要在补丁中声明配置档偏好，请将 `ui-conversation` 的 `compactionThresholdPercent` 设为 1 至 100 的整数。未提供聊天偏好的配置档使用 `compaction-basic.thresholdRatio` 及其按模型覆盖。
3. 用更新后的补丁加载配置档。在聊天中重新打开用量面板，确认保存的百分比。
