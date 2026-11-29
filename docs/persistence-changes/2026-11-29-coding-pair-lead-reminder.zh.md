---
description: "记录持久化类型更改及其兼容性确认。"
kind: persistence-change
---

# 2026-11-29-coding-pair-lead-reminder

[English](2026-11-29-coding-pair-lead-reminder.md) | 中文

## 概述

为结对编程主导者提醒新增持久化来源种类。

## 目录

- [声明](#declaration)
- [兼容性](#compatibility)
- [验证](#verification)
- [开发备注](#dev-note)

<a id="declaration"></a>
## 声明

```yaml persistence-change
schemaVersion: 1
id: 2026-11-29-coding-pair-lead-reminder
baseline: false
changes:
  - root: "event:agent/inbox/spliced"
    previous: "2026-11-19-cua-input-notices"
    after: "5e2733d9db4ea5acb5c8d18f46072ea42bb77fe305a0aaf0380075a86840e4f2"
    decision: same-version
  - root: "event:developer/message"
    previous: "2026-11-19-cua-input-notices"
    after: "922732764793c751b75c860da3c13039e36b6f79c15e4af6c502776d30727c3f"
    decision: same-version
  - root: "event:session/title-llm-request"
    previous: "2026-11-19-cua-input-notices"
    after: "00e8dd4c3cd0107a9bb3f84a18fd6d7845d27dd7a6912fbb33b2f08187b453b6"
    decision: same-version
  - root: "event:user/message"
    previous: "2026-11-19-cua-input-notices"
    after: "6100897c686d3a1166e22618cf3a4c974dcbd438fcf5234cc221e9af31541876"
    decision: same-version
```

<a id="compatibility"></a>
## 兼容性

现有记录仍然有效，新版读取器会保留其既有含义。旧版 v4 读取器会准入并保留所有非空且由生产者拥有的来源种类，将提醒作为普通用户角色模型上下文纳入请求，消费者对未知种类执行默认分支。新来源只标注提醒文本，不改变任何现有种类的含义，因此新旧记录混合时仍然安全，无需提升格式版本。

<a id="verification"></a>
## 验证

pnpm exec vitest run packages/session/session-format-v3-to-v4/tests/message-sources.spec.ts packages/subagent/tool-subagent/tests/tool-subagent.spec.ts 通过 73 个测试，覆盖未知直接来源的准入与保留，以及每个步骤只注入一次提醒。pnpm exec vitest run --config vitest.e2e.config.ts apps/cli/tests/web-agent-presets.e2e.ts 通过 53 个测试。pnpm run test:snapshot -t pair-of-coders 通过 1 个定向快照测试。

<a id="dev-note"></a>
## 开发备注

无。
