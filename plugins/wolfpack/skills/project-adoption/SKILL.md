---
name: project-adoption
description: How to bring an existing project under the team's rules - inventory the documents, CLAUDE.md and structure it already has, check each one against the code, migrate documents to templates one at a time, reduce CLAUDE.md to project facts, and record debt as issues. Use when a repository had code, documents or a CLAUDE.md before the docs system was installed, and whenever someone finds a legacy, outdated or contradicting document.
---
# Project adoption

Follow `team-charter` and `docs-system`. The goal: an existing project follows the wolfpack standard like a new one, without a stop of the work and without lost knowledge. The Brain sees every difference and decides which of the project's own ways stay.

## Principles
1. **The code is the truth about what the product does today.** A document that disagrees with the code is wrong. Correct the document. If you think the code is the bug, open an issue document; do not "correct" the document to an intent the code does not have.
2. **The code does not say why or what next.** Reasons, priorities and plans come from the Brain and the decision documents. If an old document is the only source of a reason, keep the reason and mark it "not confirmed" until the Brain confirms it.
3. **Small steps.** One document or one group of rules per pull request. No rewrite of everything at once. Fix every link to a file you move.
4. **Nothing is lost silently.** Content with no place in a template becomes a `proposed` decision for the Brain: keep, move or delete.
5. **The wolfpack standard is the default, and the Brain is told.** In every area the standard covers, the project moves to the standard. The project's own way stays only where the Brain says "keep"; that is then a row in `docs/memory.md`. Nothing is changed before the Brain has seen the comparison, and nothing is kept without the Brain's word.

## What the standard covers
| Area | The wolfpack standard |
|---|---|
| Documents | Every document under `docs/` is made from a template, at a fixed path, with generated indexes and the status board (`docs-system`) |
| Process | Stages and gates; the Brain approves through document statuses and decision documents (`feature-workflow`) |
| Estimates | Sizes XS to XL, never people or time |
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

Where the standard says nothing (language, framework, naming, test tools, CI set-up, deploy), the project's own rule simply stays. It needs no row.

## Procedure
1. **Install** (docs-keeper). Run `check_docs.py --init --ci`. The git check judges only new branches and the commits on them, so the existing history stays as it is. The documents already in `docs/` go into `docs/_tools/legacy.txt` and are exempt from the form checks. `docs/memory.md` is created. Do not move anything now.
2. **Inventory** (docs-keeper). Create `docs/adoption.md` from the `adoption` template. List every legacy document, every rule in `CLAUDE.md` and other instruction files, and every place where documents live outside `docs/`. Give each row a target and an owner role. Do not judge the content yet.
3. **Compare with the standard and tell the Brain** (docs-keeper, with the role that owns each area). Fill the "Standards" table: one row per area above where the project does something else, or nothing. For each row give what the project does today (with the file that says so), the standard, what changes if the project adopts it (files that move, rules that go, work it adds), and a recommendation. Recommend the standard. Recommend "keep" only when the project's way is stricter than the standard, or the standard cannot work in this project; say why. Then report the table to the Brain and stop.
   - The Brain answers `wolfpack`: the row is migrated in the steps below.
   - The Brain answers `keep`: for branches or commits, also switch that check off as `git-conventions` says. Add a row to "Overrides of the wolfpack standard" in `docs/memory.md` with the Brain's words and the date. The project's rule stays where it is. Every agent then follows it.
   - No answer: the row is `pending`. Change nothing for it, and ask again in every report. The adoption is not `done` while a row is pending.
4. **Foundation from the code** (product-strategist, architect, market-hunter, domain-researcher). The architect writes `docs/tooling.md` from the build files, test folders and CI configuration (`toolchain`). Write the brief, the roadmap, the market overview and the glossary. Read the code first, then the legacy documents as sources. Where they disagree, the code wins: record the conflict in the "Conflicts" table.
5. **Migrate one document at a time.** The owner role of the target type does it:
   - Check each claim against the code. Mark the row: correct, outdated, wrong.
   - Write the new document from its template with the facts that are still true. Link the old document under "Links" or "Sources".
   - Update every link to the old file, in documents, `CLAUDE.md`, the README and code comments.
   - Delete the old file and remove its line from `legacy.txt`. A document with no fitting template is a "Standards" row for the Brain: split it into templates, delete it, or keep it as reference (an override in `docs/memory.md`).
   - Run the checker. Set the row to `migrated`.
6. **CLAUDE.md.** A plugin cannot ship a `CLAUDE.md`; the plugin's skills, agents and hooks carry the team's rules instead. Sort every rule in the repository's `CLAUDE.md`:
   - *Team process* that this plugin covers (workflow, documents, reviews, merging): it is a "Standards" row. With the Brain's `wolfpack`, remove it. With the Brain's `keep`, it stays in `CLAUDE.md`, is an override in `docs/memory.md`, and wins in this repository.
   - *Project fact* (what the product is, platforms, architecture, known limits): move it to its document (brief, tech design, research, decision) and leave one line with a link.
   - *Project rule* that is specific to this code (build and test commands, naming, things never to do here): keep it.
   The result is a short `CLAUDE.md`: what this repository is, how to build and test it, its own rules, and "this project uses the wolfpack plugin; documents are under `docs/`". Show the Brain the diff before it merges. Never delete a rule the Brain wrote without the Brain's approval.
7. **Debt.** A structure problem in the code that you find on the way (dead code, duplicated logic, a missing test, an outdated dependency) becomes an issue document with kind `debt`. Do not fix it inside a migration pull request. The Brain puts debt on the roadmap.
8. **Accessibility, security, privacy and performance** (uxui-designer, design-reviewer, security-reviewer, privacy-reviewer, architect, qa-engineer). Write the accessibility baseline, the security baseline, the privacy baseline and the performance budget from what the code does today; use the project's existing documents on these subjects as sources and link them. The data inventory comes from the code, not from the privacy notice. Then run one accessibility audit of the main screens against the baseline's criteria (a design review named `project-audit`), one project audit for security (`security-verification`) and one for privacy (`privacy-compliance`), both "Audit a whole project", and measure each budget once. Each failure becomes an issue document, kind `risk` or `debt`. Do not fix them inside the adoption. Features that were shipped before the adoption do not get reviews after the fact.
9. **Done** when no "Standards" row is pending, `legacy.txt` is empty or holds only documents the Brain chose to keep, every `CLAUDE.md` row is `done`, and the checker is clean. Set `docs/adoption.md` to `done`.

## During normal work, in every project
- When you find a document that disagrees with the code you are reading: correct it in the same pull request if your role owns it. If not, add a flag for the owner. Do not leave it and do not work from it.
- When two documents disagree: check the code, correct the wrong one, and add a row to "Conflicts" if `docs/adoption.md` exists.
- When you change code: update every document that describes that behavior, in the same pull request.
- New work does not wait for the adoption to finish. A feature in an adopted project needs the same gates as in a new one.
