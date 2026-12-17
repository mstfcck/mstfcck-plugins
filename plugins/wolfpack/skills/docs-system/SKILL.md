---
name: docs-system
description: The rules for every file under docs/ - the fixed folder layout, the template each document type must use, the generated indexes, the writing rules (Simplified Technical English), and the checker that enforces form and stage gates. Use before creating, changing, moving or reviewing any document in docs/, and at the end of every piece of work.
---
# Docs system

`docs/` is the team's shared memory. Every document has a fixed type, location and template. A checker enforces this. No free-form documents.

## Create or change a document
1. Find the type in `docs/_templates/`. The template's `path:` line is where the document goes: `{date}` is the creation date as `YYYYMMDD` and never changes, `{name}` is kebab-case. **Every document about one feature uses the feature's name**; the gates find documents by it. A new review of the same feature is a new document in a new date folder; a second one on the same day is `{name}-r2.md`, then `-r3`.
2. Copy the template. In the frontmatter, remove `path`, `index` and `max_lines`. Add `title`, `created` and `updated` (`YYYY-MM-DD`). Give `status` one value from the template's list. `owner` is the template's role; where the template says `any`, it is the role that writes the document. `created` equals the folder date. Keep any other key of the template with one of its values; a feature's `size` alone can wait until `approved`.
3. Fill every section. Keep every `## ` heading. Replace every `<placeholder>`. Write "None." where a section does not apply and "Pending." where the work is not done.
4. On every change: set `updated` and `status`, add one line to `## Log`. A change of form only, made by the adapter, adds the Log line and does not set `updated`. `docs/changelog.md` has no Log: the developer adds lines under "Unreleased"; the qa-engineer moves them under "Released" with the version when a release is `released`.
5. Run `python3 docs/_tools/check_docs.py --fix` and fix every error before you report. It also regenerates the indexes and `docs/status.md`: never edit those by hand. They are part of every document change: "only this document" still includes them. Commit documents and indexes with the work.

## What the checker does
- **Form:** type, frontmatter, owner, folder and name, dates, statuses, sections, line limit, unfilled placeholders, broken links, stale research. There is no exemption: a document has this form or is in `docs/_archive/`.
- **Gates:** a feature's `status` (`approved`, `building`, `ready`, `shipped`), a `resolved` issue and a `released` release must be backed by documents. The error names what is missing, and `docs/status.md` shows what each feature still needs for its next stage.
- A gate that blocks means the earlier stage is not done. Do it or escalate. Never change a status, a verdict or a key to pass.
- Warnings do not fail: long sentences, estimates in people or time, an old privacy baseline.
- No `docs/_tools/`, or the hook says "ADAPT FIRST"? Tell the Brain and ask: the adapter starts on the Brain's words. Nobody edits `docs/_tools/` or `docs/_templates/`: the hook blocks it.
- The full layout table, the checker's options and the gate table are in `reference.md` next to this file. Read it when you need one of them, not before.

## Writing rules
Simplified Technical English. They apply to every document.
1. One idea per sentence: 20 words for an instruction, 25 for a description.
2. Active voice. Instructions as commands: "Run the tests."
3. One word, one meaning; `docs/glossary.md` decides. Propose a new term to the docs-keeper.
4. Simple tenses. No noun clusters longer than three words.
5. The answer first, then the support. A table or a list before a paragraph.
6. Exact values: numbers, dates, versions, paths, URLs. No "soon", "some", "fast".
7. No filler, no praise, no history. Each fact lives in one document; link to it.

Short is a requirement: every template has a line limit. The frontmatter and the Log do not count. A document that does not fit holds more than one subject; split it.
