---
kind: upgrade-guide
description: "New Web Sessions now default to Pair of coders with Agent Teamwork enabled instead of Standard with Teamwork disabled."
---
# Web Sessions default to Pair of coders

English | [中文](guide.zh.md)

## Change

Web previously created a Session with the `standard` preset and Agent Teamwork off when no saved choices existed. It now selects `pair` and saves Teamwork on for a new Pair of coders root. Pair of coders creates its one partner independently; Teamwork adds the shared task board. Saved preset defaults and existing Session Team selections still take precedence, and other presets still start with Teamwork off.

This affects Web and Desktop users who have not saved a preset default, and users who start a new Pair of coders Session without a saved Team selection.

## Migration

1. To retain Standard as the new-Session default, open **Settings → Agent presets** and choose **Set as new task default** for Standard mode.
2. To also keep Teamwork off when starting Pair of coders, replace or add the `agent-team` entry in `$DSH_HOME/profiles/<surface>/cordis.patch.yml`, where `<surface>` is `web` or `desktop`, restating its complete configuration:

   ```yaml
   - id: agent-team
     config:
       maxTasks: 256
       defaultEnabled: false
       defaultEnabledPresets: []
   ```

3. Start one new Session without choosing a preset and confirm it shows Standard with Agent teamwork Off. Start a new Pair of coders Session and confirm its Agent teamwork state is also Off.
