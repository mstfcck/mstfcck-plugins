---
name: project-adaptation
description: How the adapter brings a project to the form of the installed wolfpack version - run the mechanical install, record the work in docs/adaptation.md, bring documents of an older version to the current form, write the content of docs/_archive into templates checked against the code, sort CLAUDE.md, record debt as issues, and offer the optional deletion of the archive at 100%. Use when a repository has code or documents and no wolfpack, when the hook says ADAPT FIRST or ADAPTATION OPEN, when the Brain starts the adapter, and whenever someone finds an old, outdated or contradicting document.
---
# Project adaptation

Follow `team-charter` and `docs-system`. The goal: the project has 100% the form of the installed wolfpack version, and no knowledge is lost. Three triggers, one procedure: (A) a repository with code or documents and no wolfpack; (B) a project on an older wolfpack, where the hook says "ADAPT FIRST" at session start, the lead thread asks the Brain, and the Brain says to start; (C) the Brain starts the `adapter` agent directly, at any time.

## Principles
1. **The code is the truth about what the product does today.** A document that disagrees with the code is wrong: correct it. If you think the code is the bug, open an issue document.
2. **The code does not say why or what next.** Reasons, priorities and plans come from the Brain and the decision documents. If an old document is the only source of a reason, keep it and mark it "not confirmed" until the Brain confirms it.
3. **Small steps.** One step of the procedure, or one document, per commit. The generated indexes and the board go with it. Correct every link to a file that moves.
4. **Nothing is lost silently.** The install moves files; it deletes none. Each archived file has a row, and a row closes only as `migrated`, or as `dropped` with the reason.
5. **No invented evidence.** Write "Pending." where a fact is unknown. Never write a verdict, a review, a result or an approval that did not happen.

## What the standard covers
| Area | The wolfpack standard |
|---|---|
| Documents | Every document under `docs/` is made from a template, at a fixed path, with generated indexes and the board (`docs-system`) |
| Process | Stages and gates; the Brain approves through document statuses and decision documents (`feature-workflow`) |
| Estimates | Feature sizes S to XL; work of one task is an issue; never people or time |
| Merging | `merge: brain` unless the Brain allows `auto` |
| Design | Design before code; foundations; a design review on every UI change (`design-process`) |
| Tooling | Each need has a tool that fits the platform, recorded in `docs/tooling.md`. The project's working tools stay; only gaps are filled (`toolchain`) |
| Accessibility | WCAG 2.2, at least level AA, checked criterion by criterion on every UI change (`accessibility-conformance`) |
| Security | OWASP ASVS 5.0 at a level the Brain chose (`security-verification`) |
| Privacy | Markets, researched laws, data inventory, core checklist (`privacy-compliance`) |
| Performance | A budget in numbers, measured |
| Reviews | Numbered findings, each with a concrete case; documents must match the code |
| Debt | `debt` issues and `shortcut:` comments, listed on the board |
| Branches | Conventional Branch 1.1.0: `<type>/<description>` (`git-conventions`) |
| Commits | Conventional Commits 1.0.0: `<type>[(scope)]: <description>`; pull request titles too (`git-conventions`) |
| Instruction files | `CLAUDE.md` and similar files hold project facts and project rules only; the plugin carries the team process |
| Writing | Short sentences, exact values, a line limit per document |

The adapter never chooses "keep" for an area in this table. Only the Brain can, and the Brain's decision is respected (next section). Where the standard says nothing (language, framework, naming, test tools, CI, deploy), the project's own rule stays. It needs no row.

## The Brain's own decisions
A decision that the Brain made for this project wins over the standard. Its place is `docs/memory.md`: the "Overrides of the wolfpack standard" table, with the Brain's words and the date. Read it before every other step. You never add, change or remove a row there without the Brain's words.
- An override row for an area of the table above: add the area to "Standards" with State `kept: memory row N`. That row is closed. Do not change the area.
- A document that the Brain said stays as it is (a list, a log, a data sheet): it becomes a `reference` document. Add the frontmatter (`created` is the date the file names, else today), move it to `docs/reference/{name}.md`, and correct the links to it and inside it. Change nothing else in its content. Its Archive row gets that path as Target and State `kept: memory row N`.
- An override row for "Branches" or "Commits": `check_git.py` reads the row and does not check that part. No other file turns a check off.
- An override row whose wording names something that this version removed (an old path, an old list): respect what it means, and put new wording for the row under "Needs the Brain". The row changes only with the Brain's words.
- An override that a rule of the docs check makes impossible (a form rule, a gate): do not bend the document and do not drop the Brain's decision. Write a `proposed` decision document that names both, and a feedback entry (`self-assessment`): the plugin must learn this case.
- A choice of the Brain that you find outside `docs/memory.md` (in `CLAUDE.md`, in an old document, in the old "Standards" table of an earlier adaptation): quote it in your report under "Needs the Brain" and ask the Brain to confirm it. Until then the row waits.

## Who does what
The adapter owns every step and every row of `docs/adaptation.md`. It may write outside `docs/`: links in the README, `CLAUDE.md` and code comments. It does not change product code. A subagent cannot start another agent. For content that needs another craft (brief, baselines, design foundations, tech designs), the adapter sets the role as the row's Owner and names the role and the target document in its report. The lead thread starts that role. The adapter closes the row when the document exists.

## Procedure
The state is in `docs/adaptation.md`, not in memory. At every start run step 1 (safe to repeat), read the document, and go on at the first `waiting` row.

1. **Install.** Run `python3 "${CLAUDE_PLUGIN_ROOT}/skills/docs-system/scripts/check_docs.py" --init --ci "<repository root>"`. `${CLAUDE_SKILL_DIR}/../docs-system/scripts/check_docs.py` is the same file. Prefer the full path that the hook's ADAPT FIRST message prints. The project's copy in `docs/_tools/` cannot run `--init`. The command replaces `docs/_tools/` and `docs/_templates/`, writes the version to `docs/_tools/wolfpack.json`, and moves every document under `docs/` that has no type of this version to `docs/_archive/<same path>`. It deletes only the old `legacy.txt` list. `--ci` writes `.github/workflows/docs-check.yml` only when that file does not exist; a workflow that exists is the project's and stays. After the command, read every change it made outside `docs/` (`git status`, `git diff -- . ':!docs'`): a file of the project that changed there is yours to check and to name in your report. On an older wolfpack it also does what needs no judgement: it corrects links to moved files, gives a section its new name, sets the owner of each type, writes the flag status as `open` or `done`, moves `Kind:`, `Severity:`, `Feature:` and `Size:` into the frontmatter (`feature` from the links where the line is missing: the features they name, or `none`), and adds a "Not recorded" line for a section that an old review cannot have. It lists in `wolfpack.json` (`settled`) the documents that were `shipped`, `resolved` or `released` before this version: their form is checked, their gates are not, because nobody can make that evidence now. The errors that stay need a judgement: they are your work. Nobody edits `docs/_tools/` or `docs/_templates/` by hand.
2. **Record.** Create `docs/adaptation.md` from the `adaptation` template, or continue it and set it to `in-progress`. A document in the form of an older version: write it again from the template and carry its rows over. Rows that an earlier adaptation closed stay closed. Do not change the template's tables. An older install recorded no version: write `unknown` as the old version. Add:
   - "Versions": one row, from the old version (or `none`) to the installed one, `waiting`.
   - "Archive": one row per file in `docs/_archive/`, with the file's full path.
   - "Outside docs": every rule in `CLAUDE.md` and other instruction files, every document folder outside `docs/`, every file with a link to a moved file.
3. **Documents of an older version.** Run `python3 docs/_tools/check_docs.py`. Group the errors by document. For each document add a row to "Documents of an older version" with what this version needs, then fix it: missing sections, new frontmatter keys (`kind`, `severity`, `feature`, `size`), statuses, flag rows, owners, dates. Set the row `done` when the document has no error and holds no "Pending." that you added. A change of form only gets a Log line and does not set `updated` (that date says when the content was last checked) and does not touch an approval. A section that this version added to a document of another role: add it with "Pending.", name the owner in the row, and the row waits for that role. A value that changes a gate or a meaning (an issue's `kind`, a feature's `size`, an XS feature that must become an issue or get a size) is set by the document's owner role: set it yourself only when the document leaves no doubt. A flag for two roles becomes two rows; a flag for the lead thread is for `lead`.
   - A gate error is not a form error. Never change a status or a verdict to clear it. The row waits for the role that owns the missing document (steps 6 and 9).
4. **Links.** The install corrected the links inside `docs/`. Correct the rest: the README, `CLAUDE.md`, code comments, and the links inside a file that moved. A path written as plain text in an accepted decision, a settled document or a review finding stays: it says what was true then. Search for the old paths (`git grep`) and add an "Outside docs" row for each file you find. Do the Brain's kept documents first ("The Brain's own decisions"), so that each link is corrected once. Set each "Outside docs" row `done`. Run `python3 docs/_tools/check_docs.py --fix`. New work waits for steps 1 to 4 and a clean docs check. It does not wait for the later steps.
5. **Standards.** Fill the "Standards" table: one row per area above where the project does something else, or nothing. Give what the project does today (with the file), the standard, and what changes. Show the table to the Brain before you change these areas; the Brain can stop you. As a subagent, put it under "Needs the Brain" in your report and continue with the other steps. Set a row `done` when the project follows the standard.
6. **Foundation from the code.** Each document you ask for in this step and in step 9 is a row in "Foundation, baselines and audits". Ask for each missing document from its owner: the architect (`docs/tooling.md` from the build files, test folders and CI configuration, `toolchain`), the product-strategist (brief, roadmap), the market-hunter (market overview), the docs-keeper (glossary) and the uxui-designer (design foundations, and one design concept that records the existing look; it is `chosen` when the Brain confirms it). They read the code first, then the archive as a source. Where the two disagree the code wins: add a "Conflicts" row.
7. **Archive, one file at a time.**
   - Check each claim against the code. Fill "Checked against code": correct, outdated or wrong.
   - Write the facts that are still true into the target document from its template. Name the archived file in the target's Log line; do not link into `docs/_archive/` from a new document.
   - A record with no verdict of its own (a measurement log, a run list) does not become a review or a QA report: that needs a verdict that nobody gave. Ask the Brain: keep it as a `reference` document, or drop it.
   - Content with no fitting template: split it over templates. If no fact in it is still true, set `dropped` with the reason.
   - Run the docs check. Set the row `migrated`.
8. **CLAUDE.md.** The plugin's skills, agents and hooks carry the team's rules. Sort every rule, one "Outside docs" row each:
   - *Team process* that the plugin covers: remove it.
   - *Project fact*: move it to its document and leave one line with a link.
   - *Project rule* for this code (build and test commands, naming, things never to do here): keep it.
   The result is short: what this repository is, how to build and test it, its own rules, and that documents are under `docs/`. Show the Brain the diff in your report.
9. **Accessibility, security, privacy and performance.** Ask for the baselines and the budget from their owners (uxui-designer, security-reviewer, privacy-reviewer, architect), written from what the code does today, with the archive as a source. The data inventory comes from the code, not from the privacy notice. Then ask for one accessibility audit of the main screens (a design review named `project-audit`), one security and one privacy audit ("Audit a whole project" in `security-verification` and `privacy-compliance`), and one measurement of each budget. Each failure is an issue document, kind `risk` or `debt`. Do not fix them here. A feature that shipped before the adaptation gets no review after the fact.
10. **Debt.** A structure problem in the code that you find on the way is an issue document with kind `debt` and `feature: none`. Link it under "Debt found". Do not fix it. The Brain puts debt on the roadmap.
11. **Done = 100%.** All three are true: no row in any table is `waiting`; `python3 docs/_tools/check_docs.py` prints `docs OK`; the plugin's `check_docs.py --board "<repository root>"` shows `wolfpack` with equal `project` and `plugin` versions and an empty `differs`. Set the Versions row `done` and the document to `done`.
12. **Offer the deletion, only then.** When `docs/_archive/` is already empty, write "Nothing to delete." and stop. Offer the Brain the choice: delete `docs/_archive/`, or keep it. The choice is optional; to keep it is a valid end. Write the date of the offer and the Brain's answer under "Delete the archive". Delete `docs/_archive/` only on the Brain's words, then run `--fix`. The "Archive" rows stay.

## During normal work, in every project
- When you find a document that disagrees with the code you are reading: correct it in the same pull request if your role owns it. If not, add a flag for the owner in the feature; open an issue when there is no feature. Do not work from it.
- When two documents disagree: check the code, correct the wrong one, and add a row to "Conflicts" if `docs/adaptation.md` exists.
- When you change code: update every document that describes that behavior, in the same pull request.
- A document with no type, a folder of documents outside `docs/`, or an ADAPT message from the hook: do not repair it yourself. Report that the adapter must run.
