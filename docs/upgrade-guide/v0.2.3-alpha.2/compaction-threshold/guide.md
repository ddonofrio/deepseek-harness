---
kind: upgrade-guide
description: "The compaction trigger uses the full model window and removes the headroomTokens setting."
---

# Automatic compaction threshold

English | [中文](guide.zh.md)

## Change

`compaction-basic` replaces its fixed headroom with a trigger based on the full context window. The default threshold is 75%. The summary request defaults to a separate output cap of 8,192 tokens.

## Migration

1. Remove `headroomTokens` from the `compaction-basic` entry and from each of its `modelPolicies` in `cordis.yml` and profile patches. If you relied on that value as the summary output cap, set `maxTokens` explicitly at the same level.
2. In Web or Desktop, open the context meter, move the threshold marker, and select **Apply**. To declare the profile preference in a patch, set `ui-conversation`'s `compactionThresholdPercent` to a whole number from 1 to 100. Profiles without the chat preference use `compaction-basic.thresholdRatio` and its model overrides.
3. Load the profile with the updated patch. In chat, reopen the meter to verify the saved percentage.
