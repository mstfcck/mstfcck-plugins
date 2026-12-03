# wolfpack

A Claude Code plugin marketplace with one plugin, `wolfpack`: a disciplined software team for Claude Code Projects.

You are the **Brain**: you bring ideas and make the decisions. The Project coordinator is the tech lead. Threads do the work with the role agents. The team researches the market, challenges every idea before designing it, designs before building, checks localization and accessibility on every UI change, and records every step in short documents made from fixed templates.

## How it works

```
Foundation    docs-keeper, market-hunter, domain-researcher, product-strategist, uxui-designer
Brain's idea
  -> Evaluate      product-strategist (+ market-hunter, domain-researcher)   feature document, verdict
  -> Design        uxui-designer -> Claude Design artifact -> design-reviewer
  -> Architecture  architect                                                 feasibility, tech design, tasks
  -> Build         developer
  -> Verify        code-reviewer, qa-engineer, design-reviewer
  -> Ship          docs-keeper check, then the Brain merges (or the thread, if the Brain set `merge: auto`)
  -> Release       qa-engineer                                               release document, store checklist
```

The Brain approves at every arrow. Agents do not share memory: they communicate through the documents in each app's repository.

## The docs system

Every document under `docs/` has a fixed type, path and template. Indexes are generated.

| Path | Type | Owner |
|------|------|-------|
| `docs/product/brief.md`, `roadmap.md` | brief, roadmap | product-strategist |
| `docs/backlog/features/YYYYMMDD/{name}.md` | feature | product-strategist |
| `docs/backlog/issues/YYYYMMDD/{name}.md` | issue | whoever finds it |
| `docs/decisions/YYYYMMDD/{name}.md` | decision | whoever records it |
| `docs/research/YYYYMMDD/{name}.md` | research | domain-researcher |
| `docs/market/overview.md`, `competitors/{name}.md`, `reports/YYYYMMDD/{name}.md` | market | market-hunter |
| `docs/design/foundations.md`, `concepts/`, `features/`, `reviews/` | design | uxui-designer, design-reviewer |
| `docs/architecture/YYYYMMDD/{name}.md` | tech-design | architect |
| `docs/verification/code-reviews/`, `qa/` | code-review, qa-report | code-reviewer, qa-engineer |
| `docs/releases/YYYYMMDD/{name}.md` | release | qa-engineer |
| `docs/changelog.md` | changelog | developer |
| `docs/glossary.md` | glossary | docs-keeper |
| `docs/index.md`, `docs/*/index.md` | generated | checker |

`check_docs.py` enforces it. It needs only Python 3.

- **Form:** type, location, name, date, status, required sections, line limit, unfilled template lines, broken links, stale research and market documents, up-to-date indexes.
- **Stage gates:** a feature's status must be backed by documents. `approved` needs verdict "Go", an approved brief and a current market overview. `building` needs an approved, feasible tech design and, unless `ui: no`, an approved design brief, foundations and design review. `shipped` needs an approved code review and a passed QA report.
- **Warnings:** sentences over 25 words.

```bash
python3 docs/_tools/check_docs.py          # check, exit 1 on errors
python3 docs/_tools/check_docs.py --fix    # regenerate indexes, then check
```

`--init --ci` also adds a GitHub Actions workflow that runs the check on every pull request.

## Enforcement

| What | How | Mechanical? |
|------|-----|-------------|
| Document form and stage gates | `check_docs.py`, locally and in CI on pull requests | Yes |
| No finishing with a failing docs check | plugin `Stop` / `SubagentStop` hook blocks once and shows the errors | Yes, where plugin hooks run |
| Non-coding roles stay out of the code | plugin `PreToolUse` hook blocks Edit / Write outside `docs/` for the strategist, hunter, researcher, designer, reviewers and docs-keeper | Yes. Shell writes are caught when the agent stops: the hook compares the files outside `docs/` at agent start and stop (git repositories only; a parallel coding agent can cause a false alarm) |
| Team rules loaded in every session | plugin `SessionStart` hook adds a reminder | Yes, where plugin hooks run |
| Challenging ideas, asking the Brain, quality of the content | instructions in skills, agents and the Project instructions | No |

The hooks do nothing in a repository without `docs/_tools/check_docs.py`.

Writing rules follow ASD-STE100 Simplified Technical English and plain-language practice: short sentences, active voice, one word for one thing, exact values. The checker enforces length per document; the docs-keeper enforces the rest.

## Contents

```
.claude-plugin/marketplace.json
plugins/wolfpack/
  .claude-plugin/plugin.json
  agents/   product-strategist, market-hunter, domain-researcher, uxui-designer, design-reviewer,
            architect, developer, code-reviewer, qa-engineer, docs-keeper
  hooks/    hooks.json, wolfpack_hook.py (session reminder, role lanes, docs check on stop)
  skills/
    team-charter/        rules: challenge ideas, never fake feasibility, communicate through documents
    feature-workflow/    stages, gates, documents per stage
    docs-system/         layout, writing rules, templates/, scripts/check_docs.py
    product-discovery/   discovery checklist
    project-adoption/    bring an existing project under the rules: legacy documents, CLAUDE.md, debt
    market-research/     hunt procedure, evidence rules
    design-process/      concepts -> foundations -> feature design, design checklist
PROJECT_INSTRUCTIONS.md  paste into each Project's instructions
```

Loaded from the plugin, names are namespaced: `wolfpack:architect`, `/wolfpack:feature-workflow`.

## Setup

1. Push this folder to a GitHub repository.
2. Validate:
   ```bash
   claude plugin validate .
   claude plugin validate ./plugins/wolfpack
   python3 plugins/wolfpack/skills/docs-system/scripts/check_docs.py --selftest
   ```
3. Use it locally:
   ```bash
   claude plugin marketplace add <owner>/<repo>
   claude plugin install wolfpack@mstfcck-plugins
   ```
4. For Project cloud threads, upload the plugin as a .zip at claude.ai/customize/plugins (zip the contents of `plugins/wolfpack`, with `.claude-plugin/plugin.json` at the top level) and enable it. Upload a new zip after each plugin change. Cloud threads do not load plugins installed only in local settings.
5. In each Project, paste `PROJECT_INSTRUCTIONS.md` into Project settings > Memory and fill in "This app".
6. First work in each app: ask for the docs system to be installed (`docs-keeper`), then the market hunt and the brief.

## Limits to know

- The checker proves that the documents of a stage exist and have the right status. It cannot prove that the Brain really approved, or that the content is good.
- Plugin hooks run in Project cloud threads (tested 2026-12-03: the role-lane hook blocked a write in a thread). The Project coordinator works outside the repository, so the hooks do not apply to it; it follows the project instructions only.
- Market and research work needs web access; a cloud environment with restricted network access limits it.
- Agents cannot message each other; the documents and the coordinator carry the communication.
- Whether a Project thread can read and publish Claude Design artifacts is not stated in the official docs. `design-process` covers both cases.
- The writing rules are based on STE; they are not a certified STE implementation (the full specification has its own dictionary).
- Checklist thresholds are a baseline. The domain-researcher confirms current platform rules per project.

## Customizing

- Add your own rules to the checklists in `skills/`.
- New document type: add a template to `skills/docs-system/templates/` with `type`, `path`, `index`, `status`, `owner`, `max_lines`, then a row in the `docs-system` layout table.
- Change `model` per agent to balance cost and quality.
- Bump `version` in `plugin.json` on every change.
