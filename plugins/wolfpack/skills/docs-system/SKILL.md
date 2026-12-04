---
name: docs-system
description: The rules for every file under docs/ - the fixed folder layout, the template each document type must use, the generated indexes, the writing rules (Simplified Technical English), and the checker that enforces form and stage gates. Use before creating, changing, moving or reviewing any document in docs/, and at the end of every piece of work.
---
# Docs system

`docs/` is the team's shared memory. Every document has a fixed type, location and template. A checker enforces this. No free-form documents.

## Create or change a document
1. Find the type in `docs/_templates/`. The template's `path:` line is where the document goes: `{date}` is the creation date as `YYYYMMDD` and never changes, `{name}` is kebab-case. **Every document about one feature uses the feature's name**; the gates find documents by it. A new review of the same feature is a new document in a new date folder.
2. Copy the template. Frontmatter keys: `type`, `title`, `status` (one value from the template's list), `owner` (your role), `created`, `updated` (`YYYY-MM-DD`). Keep any other key of the template with one of its values.
3. Fill every section. Keep every `## ` heading. Replace every `<placeholder>`. Write "None." where a section does not apply and "Pending." where the work is not done.
4. On every change: set `updated` and `status`, add one line to `## Log`.
5. Run `python3 docs/_tools/check_docs.py --fix` and fix every error before you report. It also regenerates the indexes and `docs/status.md`: never edit those by hand. They are part of every document change: "only this document" still includes them. Commit documents and indexes with the work.

## What the checker does
- **Form:** type, frontmatter, folder and name, dates, statuses, sections, line limit, unfilled placeholders, broken links, stale research.
- **Stage gates:** a feature's `status` must be backed by the documents of the earlier stages. The error names what is missing, and `docs/status.md` shows what each feature still needs for its next stage.
- A gate that blocks means the earlier stage is not done. Do it or escalate. Never change a status, a verdict or a key to pass.
- Warnings do not fail: long sentences, estimates in people or time, an old privacy baseline.
- No `docs/_tools/`? Run `python3 "${CLAUDE_SKILL_DIR}/scripts/check_docs.py" --init --ci` once.
- The full layout table, the checker's options, the legacy list and the gate table are in `reference.md` next to this file. Read it when you need one of them, not before.

## Writing rules
Simplified Technical English. They apply to every document.
1. One idea per sentence: 20 words for an instruction, 25 for a description.
2. Active voice. Instructions as commands: "Run the tests."
3. One word, one meaning; `docs/glossary.md` decides. Propose a new term to the docs-keeper.
4. Simple tenses. No noun clusters longer than three words.
5. The answer first, then the support. A table or a list before a paragraph.
6. Exact values: numbers, dates, versions, paths, URLs. No "soon", "some", "fast".
7. No filler, no praise, no history. Each fact lives in one document; link to it.

Short is a requirement: every template has a line limit. A document that does not fit holds more than one subject; split it.
