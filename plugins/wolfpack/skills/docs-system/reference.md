# Docs system: reference

Read this when you need the full layout, the checker's options or the list of gates. The core rules are in `SKILL.md`.

## Layout

| Type | Path | Owner |
|------|------|-------|
| brief | `docs/product/brief.md` | product-strategist |
| roadmap | `docs/product/roadmap.md` | product-strategist |
| feature | `docs/backlog/features/YYYYMMDD/{name}.md` | product-strategist |
| issue | `docs/backlog/issues/YYYYMMDD/{name}.md` | whoever finds it (`any`) |
| decision | `docs/decisions/YYYYMMDD/{name}.md` | whoever records it (`any`) |
| research | `docs/research/YYYYMMDD/{name}.md` | domain-researcher |
| market-overview | `docs/market/overview.md` | market-hunter |
| competitor | `docs/market/competitors/{name}.md` | market-hunter |
| reference | `docs/reference/{name}.md`: a document the Brain decided to keep in its own form (`project-adaptation`) | whoever keeps it (`any`) |
| market-report | `docs/market/reports/YYYYMMDD/{name}.md` | market-hunter |
| accessibility-baseline | `docs/accessibility/baseline.md` | uxui-designer |
| design-foundations | `docs/design/foundations.md` | uxui-designer |
| design-concept | `docs/design/concepts/YYYYMMDD/{name}.md` | uxui-designer |
| design-brief | `docs/design/features/YYYYMMDD/{name}.md` | uxui-designer |
| design-review | `docs/design/reviews/YYYYMMDD/{name}.md` | design-reviewer |
| tech-design | `docs/architecture/YYYYMMDD/{name}.md` | architect |
| security-baseline | `docs/security/baseline.md` | security-reviewer |
| privacy-baseline | `docs/privacy/baseline.md` | privacy-reviewer |
| performance-budget | `docs/performance/budget.md` | architect |
| code-review | `docs/verification/code-reviews/YYYYMMDD/{name}.md` | code-reviewer |
| security-review | `docs/verification/security/YYYYMMDD/{name}.md` | security-reviewer |
| privacy-review | `docs/verification/privacy/YYYYMMDD/{name}.md` | privacy-reviewer |
| qa-report | `docs/verification/qa/YYYYMMDD/{name}.md` | qa-engineer |
| release | `docs/releases/YYYYMMDD/{name}.md` | qa-engineer |
| changelog | `docs/changelog.md` | developer |
| glossary | `docs/glossary.md` | docs-keeper |
| tooling | `docs/tooling.md` | architect; each row names the role that owns its need |
| memory | `docs/memory.md` | whoever hears the Brain (`any`) |
| feedback | `docs/wolfpack/feedback/YYYYMMDD/{name}.md` | any role (`any`; about wolfpack itself, see `self-assessment`) |
| adaptation | `docs/adaptation.md` | adapter |

- Where the owner is `any`, `owner:` is the role that writes the document. For every other type, `owner:` must be the role in this table.
- `YYYYMMDD` is the creation date and equals `created`. It never changes; the document is updated in place.
- `{name}` is kebab-case. **Every document about one feature uses the feature's name** (design brief, design review, tech design, code review, security review, privacy review, QA report). A review of an issue uses the issue's name; a review of the whole project starts with `project-audit`. The gates find documents by this name only: a document with another name (a project-level design, a review of one part) counts for no gate. A name is used by one feature or one issue only.
- A new review or QA run of the same feature is a new document in a new date folder. A second one on the same day is `{name}-r2.md`, then `-r3`, in the same folder. The latest one counts: the newest date folder, then the highest round. (A file `x-r2.md` is round 2 of `x` unless a feature or an issue is named `x-r2`.)
- `docs/index.md` and each area's `index.md` are generated. Never edit them by hand.
- `docs/wolfpack/feedback/` holds feedback about wolfpack itself, per `self-assessment`. `python3 docs/_tools/check_docs.py --feedback` prints the open entries and the hook's blocks as one report. The report leaves the project: each block message is printed without its file paths and without its quoted names.
- `python3 docs/_tools/check_docs.py --stats` prints who worked on what and how many tokens it took: by role, by model, by branch and for the latest runs. `Requests` and `Peak context` show why a total is large: each request reads the whole context again. When the context of the lead thread passes each 100k tokens, the hook tells the Brain to start a new thread. The hook records the rows in `.git/wolfpack/runs.jsonl` when an agent or a session stops; they stay on this machine and are never committed.
- `docs/memory.md` holds the Brain's standing decisions. `--init` creates it. The hooks give its text to every session and subagent. `team-charter` rule 12 says when to add a row.
- `docs/_templates/` holds the templates, `docs/_tools/` the docs check, `check_git.py` (`git-conventions`), `run_quiet.py` (`python3 docs/_tools/run_quiet.py <command>` runs a long command such as a test suite and prints only the exit code, the failure lines and the end; the full output goes to a file) and `wolfpack.json` (the installed wolfpack version, and `settled`: the documents that were shipped, resolved or released before it, whose gates are not judged again). Nobody edits them, the lead thread included: the hook blocks it. They change only through `--init`.
- `docs/_archive/` holds what the project had before it took this form, at the same paths, until the Brain deletes it. Never edit it. Never link to it from a new document. Each file needs a row in `docs/adaptation.md`.
- No other folder under `docs/` may start with `_`.

## The checker

- `python3 docs/_tools/check_docs.py` checks; exit code 1 on any error.
- `--fix` also regenerates the indexes and writes `docs/status.md`, the board: what waits for the Brain, each feature's stage and what its next status still needs, blockers (open issues that are blocking or high, and a latest review or QA run that did not pass), open flags, debt (debt issues, `shortcut:` comments in the code, and tooling rows that are `gap` or `to set up`), and health. Read it to answer a status question. Never edit it. "Waits for the Brain" holds only what the Brain alone can do: a `proposed` decision or concept (decide); an `in-review` design brief, or a `draft` brief, roadmap, foundations, security baseline, privacy baseline or performance budget (approve); a feature at `evaluating` with `Verdict: Go` (approve); a feature at `ready` with `merge: brain` (merge).
- `--init` runs only from the plugin: `python3 "<plugin>/skills/docs-system/scripts/check_docs.py" --init --ci "<repo>"`. The adapter runs it (`project-adaptation`). It replaces `docs/_tools` and `docs/_templates` with the plugin's, writes the version to `docs/_tools/wolfpack.json`, creates `docs/memory.md` if it is missing, and moves every document under `docs/` that has no type of this version to `docs/_archive/<same path>`. It deletes no document. `--ci` adds `.github/workflows/docs-check.yml`, a GitHub Actions workflow that runs the docs check and the git check on every pull request, only when that file does not exist. A workflow that exists is the project's: `--init` never writes over it, and prints one line when its text is not wolfpack's. Then it runs `--fix`.
- `--board` prints the same board as JSON, read from the documents at that moment. It writes nothing. The band and the hooks read it.
- `--feedback` and `--stats`: see "Layout". `--selftest` tests the checker itself.
- After a merge or rebase, run `--fix` again: two branches that each added a document leave the index out of date or in conflict. Take either side of an index conflict, then run `--fix`.

Form errors:
- missing or unknown `type`; missing frontmatter key; wrong folder or name; invalid date;
- `created` is not the folder date; not `created <= updated <= today`; `owner` is not the template's owner (unless it says `any`);
- status or extra key not in the template's list; missing section; document over its line limit;
- a template placeholder line left unfilled; a broken link to another file;
- feature: size XS; a flag row without 5 cells (date, from, for = a role name, problem, a status that starts with `open` or `done`; a note may follow, as in `done 2026-12-06: measured`);
- a frontmatter key of the type with a value outside its list (issue: `kind`, `severity`; feature: `size`, `ui`, `merge`, ...). A feature's `size` can be missing while its status is `idea`, `evaluating` or `rejected`;
- issue or decision whose frontmatter `feature` is not a feature's name, several names (`a, b`) or `none`;
- a tool row without 9 cells, a listed status and one role as owner;
- a feature and an issue with the same name; a folder under `docs/` that starts with `_` and is not `_templates`, `_tools`, `_archive`;
- a research or market document that is `current` but not updated for more than 183 days;
- an open feedback entry that names a file of the project (feedback leaves the project);
- an index out of date.

Gate errors (a status must be backed by documents):

| Status | Needs |
|---|---|
| feature `approved` and later | `Verdict: Go` in its Evaluation section, or `Verdict: <No-go | Needs research | Go with changes>, overridden by the Brain` with the decision linked; at least one criterion id `AC-n`; an `approved` brief; an `approved` roadmap; a `current` market overview |
| feature `building` and later | an `approved` tech design with a feasible verdict; no `proposed` decision whose frontmatter `feature` names the feature; per `required` key (`security`, `privacy`, `performance`): its `approved` baseline or budget and the filled section of the tech design; unless `ui: no`: an `approved` design brief, a design concept `chosen`, `approved` foundations, an `approved` accessibility baseline, at least one `approved` design review of the feature (the latest one counts from `ready`) |
| feature `ready` and `shipped` | the latest code review `approved`; unless `ui: no`, the latest design review `approved`; the latest QA report `passed`; a "Results" row per `AC-n` whose result is not a fail (the Brain's exception for both: below); every flag `done`; no open blocking or high issue whose frontmatter `feature` names the feature; unless `ui: no`, rows without a fail in the design review's "Accessibility (WCAG 2.2)" table; with `security: required` or `privacy: required`, its latest review `approved`; with `performance: required`, rows without a fail in the QA report's "Performance" table; no `to set up` tool row that the keys depend on |
| issue `resolved`, Kind `bug`, `chore` or `debt` | the latest code review with the issue's name `approved` |
| release `released` | a result in every "Readiness" row, and no fail |
| adaptation | files in `docs/_archive/` need `docs/adaptation.md`; `done` needs a row for each archived file and no row `waiting` or `pending` |

- `designing` and `verifying` need nothing more than the status before them.
- A `shipped` feature is not judged against documents that change later (brief, roadmap, overview, baselines, foundations, concept, tooling). Its own documents (reviews, criteria, flags, decisions, issues) still count.
- Not checked by a machine: the order of the statuses, that `merge: auto` is the Brain's word, QA for an issue, who set an approval. Who sets which status: `feature-workflow`, "Who sets which status".
- A failed QA run that the Brain accepts: the latest QA report stays `failed`, its Verdict section starts with `Failed, overridden by the Brain`, and it links an `accepted` decision with `feature: <name>`. Then `ready` and `shipped` pass, when each `AC-n` with a failed row is named in an open issue with `feature: <name>`. A criterion without a row or a result still blocks. Only the Brain's words make this decision.
- A verdict other than "Go" that the Brain overrides: keep the verdict and write `Verdict: Needs research, overridden by the Brain` (or No-go, or Go with changes), and link the decision document.
- Warnings do not fail the check: sentences over 25 words (shorten them); an estimate in people or time; an approved privacy baseline not updated for more than 183 days (re-check the laws).
- Never change a status to get past a gate. If a gate blocks, the earlier stage is not done: do it, or escalate.
- A new document type needs a new template first. Propose it to the docs-keeper; do not invent a location.
