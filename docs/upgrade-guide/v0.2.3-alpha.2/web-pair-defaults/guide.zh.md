---
kind: upgrade-guide
description: "新的 Web Session 现在默认使用双人协作并开启智能体团队协作，不再默认使用标准模式并关闭团队协作。"
---
# Web Session 默认使用双人协作

[English](guide.md) | 中文

## 变更

以前没有已保存选择时，Web 会使用 `standard` preset 创建 Session，并关闭智能体团队协作。现在 Web 会选择 `pair`，并为新的双人协作根会话保存开启的团队协作状态。双人协作模式独立创建其唯一搭档；团队协作添加共享任务板。已保存的 preset 默认项与现有 Session 的 Team 选择仍然优先，其他 preset 仍默认关闭团队协作。

这会影响尚未保存 preset 默认项的 Web 与 Desktop 用户，以及在没有已保存 Team 选择时启动新双人协作 Session 的用户。

## 迁移

1. 如需保留标准模式作为新 Session 默认项，请打开**设置 → Agent 预设**，在标准模式上选择**设为新任务默认**。
2. 如需在启动双人协作时也保持关闭团队协作，请在 `$DSH_HOME/profiles/<surface>/cordis.patch.yml` 中替换或添加 `agent-team` 条目，其中 `<surface>` 为 `web` 或 `desktop`，并重述其完整配置：

   ```yaml
   - id: agent-team
     config:
       maxTasks: 256
       defaultEnabled: false
       defaultEnabledPresets: []
   ```

3. 不选择 preset，启动一个新 Session，确认它显示标准模式且智能体团队协作为关闭。再启动一个新的双人协作 Session，确认其智能体团队协作也为关闭。
