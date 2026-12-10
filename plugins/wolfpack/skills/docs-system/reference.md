# Docs system: reference

Read this when you need the full layout, the checker's options or the list of gates. The core rules are in `SKILL.md`.

## Layout


| Type | Path | Owner |
|------|------|-------|
| brief | `docs/product/brief.md` | product-strategist |
| roadmap | `docs/product/roadmap.md` | product-strategist |
| feature | `docs/backlog/features/YYYYMMDD/{name}.md` | product-strategist |
| issue | `docs/backlog/issues/YYYYMMDD/{name}.md` | whoever finds it |
| decision | `docs/decisions/YYYYMMDD/{name}.md` | whoever records it |
| research | `docs/research/YYYYMMDD/{name}.md` | domain-researcher |
| market-overview | `docs/market/overview.md` | market-hunter |
| competitor | `docs/market/competitors/{name}.md` | market-hunter |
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
| tooling | `docs/tooling.md` | architect, and the role that owns each need |
| memory | `docs/memory.md` | whoever hears the Brain |
| feedback | `docs/wolfpack/feedback/YYYYMMDD/{name}.md` | any role (about wolfpack itself, see `self-assessment`) |
| adoption | `docs/adoption.md` (existing projects only) | docs-keeper |

- `YYYYMMDD` is the creation date. It never changes; the document is updated in place.
- `{name}` is kebab-case. **Every document about one feature uses the feature's name** (design brief, design review, tech design, code review, security review, privacy review, QA report). The stage gates find documents by this name. Feature names are unique.
- A new review of the same feature is a new document in a new date folder. The latest one counts.
- `docs/index.md` and each area's `index.md` are generated. Never edit them by hand.
- `docs/wolfpack/feedback/` holds feedback about wolfpack itself, per `self-assessment`. `python3 docs/_tools/check_docs.py --feedback` prints the open entries and the hook's blocks as one report.
- `python3 docs/_tools/check_docs.py --stats` prints who worked on what and how many tokens it took: by role, by model, by branch and for the latest runs. The hook records the rows in `.git/wolfpack/runs.jsonl` when an agent or a session stops; they stay on this machine and are never committed.
- `docs/memory.md` holds the Brain's standing decisions: who the Brain is, where this project overrides the wolfpack standard, standing instructions and permissions. `--init` creates it. The plugin's hooks give its text to every session and subagent. `team-charter` rule 12 says when to add a row.
- `docs/_templates/` holds the templates and `docs/_tools/check_docs.py` the checker. Both are installed from this skill.

## The checker

- First use in a repository: `python3 "${CLAUDE_SKILL_DIR}/scripts/check_docs.py" --init --ci`. It installs the templates and the tool into `docs/`, creates the indexes, and adds a GitHub Actions workflow that runs the check on every pull request. Leave out `--ci` if the repository must not have the workflow. Run `--init` again after a plugin update to refresh the templates.
- Existing repository: the first `--init` lists the documents already in `docs/` in `docs/_tools/legacy.txt`. The checker skips them and reports their count as a warning. Do not move or rewrite them in one step: other files link to them. Use them as sources. When you migrate one to a template, remove its line. Never add a line to this file.
- `python3 docs/_tools/check_docs.py` checks. `--fix` also regenerates the indexes.
- `--fix` also writes `docs/status.md`, the board: what waits for the Brain, each feature's stage and what its next stage still needs, blockers (open issues that are blocking or high, and a latest review or QA run that did not pass), open flags, debt (debt issues, `shortcut:` comments in the code, and tooling rows that are `gap` or `to set up`), and health. Read it to answer a status question. Never edit it. "Waits for the Brain" holds only what the Brain alone can do: a `proposed` decision or concept (decide), a document that is `in-review` or a `draft` that only the Brain approves (approve), a feature at `evaluating` with `Verdict: Go` (approve), and a feature at `verifying` with `merge: brain` that lacks nothing (merge).
- `--board` prints the same board as JSON, read from the documents at that moment. It writes nothing. The band and the hooks read it.
- `--init` also installs `docs/_tools/check_git.py`. It checks the branch name and the commit messages of the branch; see `git-conventions`.
- After a merge or rebase, run `--fix` again: two branches that each added a document leave the index out of date or in conflict. Take either side of an index conflict, then run `--fix`.

Form errors:
- missing or unknown `type`; missing frontmatter key; wrong folder or name; invalid date;
- status or extra key not in the template's list; missing section; document over its line limit;
- a template placeholder line left unfilled; a broken link to another file;
- a research or market document that is `current` but not updated for more than 183 days;
- an open feedback entry that names a file of the project (feedback leaves the project);
- an index out of date.

Stage-gate errors (a feature's `status` must be backed by documents):

| Feature status | Needs |
|---|---|
| `approved` and later | `Verdict: Go` in its Evaluation; an `approved` brief; a `current` market overview |
| `building` and later | an `approved` tech design with a feasible verdict; and, unless `ui: no`: an `approved` design brief, `approved` design foundations, an `approved` accessibility baseline, and the latest design review `approved` |
| `building` and later, with `security: required` | an `approved` security baseline; the tech design's "Security" section filled |
| `building` and later, with `privacy: required` | an `approved` privacy baseline; the tech design's "Privacy" section filled |
| `building` and later, with `performance: required` | an `approved` performance budget; the tech design's "Performance" section filled |
| `shipped` | the latest code review `approved` and the latest QA report `passed`; every row of the feature's "Flags" table `done`; a row in the QA report's "Results" section for each criterion id (`AC-1`, `AC-2`, ...) of the feature; unless `ui: no`, criterion rows in the design review's "Accessibility (WCAG 2.2)" section; with `security: required`, the latest security review `approved`; with `privacy: required`, the latest privacy review `approved`; with `performance: required`, measurement rows in the QA report's "Performance" section |

- A "No-go" that the Brain overrides: write `Verdict: No-go, overridden by the Brain` and link the decision document.
- Warnings do not fail the check: sentences over 25 words (shorten them); an estimate in people or time; an approved privacy baseline not updated for more than 183 days (re-check the laws).
- Never change a status to get past a gate. If a gate blocks, the earlier stage is not done: do it, or escalate.
- A new document type needs a new template first. Propose it to the docs-keeper; do not invent a location.
