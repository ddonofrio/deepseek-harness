# AGENTS.md — Archived Agent Notes

Archived Agent Notes under the kind directories are frozen historical snapshots, not current authority. Never edit, reformat, translate, repair, delete, or move a sealed artifact; use an active Agent Note or current documentation for new decisions and facts.

The archival change may only relocate an English note, insert the `Archived: YYYY-MM-DD` line below its `Status: implemented` line, and repair or delete inbound links. Do not inspect, verify, or repair links out of archived notes.

Run the [`dsh-archive-agent-notes`](../../skills/dsh-archive-agent-notes/SKILL.md) workflow and append new artifact hashes with `pnpm run verify-archived-agent-notes --write`. The normal verifier rejects changed or missing sealed artifacts, translated or sidecar files, unknown kind folders, and invalid archive metadata.

The authorized Figma-link removal from `feature/2026-08-10-durable-workflow-runs-in-chat.md` has one exact old-to-new seal exception in `scripts/archived-agent-notes.ts`. The English-only migration may drop the retired translated and sidecar seals and reseal the English notes once, only while the manifest still seals a retired translation artifact. These exceptions permit no other content change, reversal, or deletion.
