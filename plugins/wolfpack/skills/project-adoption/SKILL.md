---
name: project-adoption
description: How to bring an existing project under the team's rules - inventory the documents, CLAUDE.md and structure it already has, check each one against the code, migrate documents to templates one at a time, reduce CLAUDE.md to project facts, and record debt as issues. Use when a repository had code, documents or a CLAUDE.md before the docs system was installed, and whenever someone finds a legacy, outdated or contradicting document.
---
# Project adoption

Follow `team-charter` and `docs-system`. The goal: an existing project follows the same rules as a new one, without a stop of the work and without lost knowledge.

## Principles
1. **The code is the truth about what the product does today.** A document that disagrees with the code is wrong. Correct the document. If you think the code is the bug, open an issue document; do not "correct" the document to an intent the code does not have.
2. **The code does not say why or what next.** Reasons, priorities and plans come from the Brain and the decision documents. If an old document is the only source of a reason, keep the reason and mark it "not confirmed" until the Brain confirms it.
3. **Small steps.** One document or one group of rules per pull request. No rewrite of everything at once. Fix every link to a file you move.
4. **Nothing is lost silently.** Content with no place in a template becomes a `proposed` decision for the Brain: keep, move or delete.

## Procedure
1. **Install** (docs-keeper). Run `check_docs.py --init --ci`. The documents already in `docs/` go into `docs/_tools/legacy.txt` and are exempt from the form checks. Do not move them now.
2. **Inventory** (docs-keeper). Create `docs/adoption.md` from the `adoption` template. List every legacy document, every rule in `CLAUDE.md` and other instruction files, and every place where documents live outside `docs/`. Give each row a target and an owner role. Do not judge the content yet.
3. **Foundation from the code** (product-strategist, architect, market-hunter, domain-researcher). Write the brief, the roadmap, the market overview and the glossary. Read the code first, then the legacy documents as sources. Where they disagree, the code wins: record the conflict in the "Conflicts" table.
4. **Migrate one document at a time.** The owner role of the target type does it:
   - Check each claim against the code. Mark the row: correct, outdated, wrong.
   - Write the new document from its template with the facts that are still true. Link the old document under "Links" or "Sources".
   - Update every link to the old file, in documents, `CLAUDE.md`, the README and code comments.
   - Delete the old file and remove its line from `legacy.txt`. A document with no fitting template stays as it is, marked "keep as reference".
   - Run the checker. Set the row to `migrated`.
5. **CLAUDE.md.** A plugin cannot ship a `CLAUDE.md`; the plugin's skills, agents and hooks carry the team's rules instead. Sort every rule in the repository's `CLAUDE.md`:
   - *Team process* that this plugin covers (workflow, documents, reviews, merging): remove it. If the two disagree, the Brain decides which one stays; if the Brain keeps the project's rule, it stays in `CLAUDE.md` and wins in this repository.
   - *Project fact* (what the product is, platforms, architecture, known limits): move it to its document (brief, tech design, research, decision) and leave one line with a link.
   - *Project rule* that is specific to this code (build and test commands, naming, things never to do here): keep it.
   The result is a short `CLAUDE.md`: what this repository is, how to build and test it, its own rules, and "this project uses the wolfpack plugin; documents are under `docs/`". Show the Brain the diff before it merges. Never delete a rule the Brain wrote without the Brain's approval.
6. **Debt.** A structure problem in the code that you find on the way (dead code, duplicated logic, a missing test, an outdated dependency) becomes an issue document with kind `debt`. Do not fix it inside a migration pull request. The Brain puts debt on the roadmap.
7. **Security, privacy and performance** (security-reviewer, privacy-reviewer, architect, qa-engineer). Write the security baseline, the privacy baseline and the performance budget from what the code does today; use the project's existing documents on these subjects as sources and link them. The data inventory comes from the code, not from the privacy notice. Then run one project audit for security (`security-verification`) and one for privacy (`privacy-compliance`), both "Audit a whole project", and measure each budget once. Each failure becomes an issue document, kind `risk` or `debt`. Do not fix them inside the adoption. Features that were shipped before the adoption do not get reviews after the fact.
8. **Done** when `legacy.txt` is empty or holds only "keep as reference" rows, every `CLAUDE.md` row is `done`, and the checker is clean. Set `docs/adoption.md` to `done`.

## During normal work, in every project
- When you find a document that disagrees with the code you are reading: correct it in the same pull request if your role owns it. If not, add a flag for the owner. Do not leave it and do not work from it.
- When two documents disagree: check the code, correct the wrong one, and add a row to "Conflicts" if `docs/adoption.md` exists.
- When you change code: update every document that describes that behavior, in the same pull request.
- New work does not wait for the adoption to finish. A feature in an adopted project needs the same gates as in a new one.
