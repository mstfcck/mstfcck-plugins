# wolfpack

A Claude Code plugin marketplace with one plugin, `wolfpack`: a disciplined software team for Claude Code Projects.

You are the **Brain**: you bring ideas and make the decisions. The **Project lead** (the Claude Code Projects session) is the tech lead: it starts threads. Each thread it starts is a **lead thread**: it starts the role agents and talks to you. The team researches the market, challenges every idea before designing it, designs before building, checks localization and accessibility on every UI change, and records every step in short documents made from fixed templates.

## How it works

```
Foundation    adapter (installs the docs system), market-hunter, domain-researcher, product-strategist, uxui-designer,
              security-reviewer (security baseline, ASVS level), privacy-reviewer (privacy baseline:
              markets, laws, data inventory), architect (performance budget)
Brain's idea
  -> Evaluate      product-strategist (+ market-hunter, domain-researcher)   feature document, verdict
  -> Design        uxui-designer -> Claude Design artifact -> design-reviewer
  -> Architecture  architect                                                 feasibility, tech design, tasks
  -> Build         developer
  -> Verify        code-reviewer, qa-engineer (+ measurements), design-reviewer, security-reviewer (ASVS),
                   privacy-reviewer (core checklist + differences per law)
  -> Ship          docs check, status `ready`, then the Brain merges (or the lead thread, if the Brain set `merge: auto`)
  -> Release       qa-engineer                                               release document, store checklist
```

The Brain approves: the brief, the roadmap, the design foundations, the security baseline (with its ASVS level), the privacy baseline and the performance budget; the chosen design concept; each feature after its evaluation; each design brief; each `proposed` decision; and the merge, unless the feature has `merge: auto`. The owner role approves the market overview, the accessibility baseline and the technical design, and tells the Brain. The board (`docs/status.md`) lists what waits for the Brain.

Work of one task (a bug, a chore, debt) starts from an issue document, not from a feature: developer, then code-reviewer, and the qa-engineer when behaviour changes. An idea for new behaviour is a feature, size S to XL.

Agents do not share memory: they communicate through the documents in each app's repository.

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
| `docs/accessibility/baseline.md` | accessibility-baseline (WCAG 2.2 level, added criteria, platforms) | uxui-designer |
| `docs/design/foundations.md`, `concepts/`, `features/`, `reviews/` | design | uxui-designer, design-reviewer |
| `docs/architecture/YYYYMMDD/{name}.md` | tech-design | architect |
| `docs/security/baseline.md` | security-baseline (ASVS level, chapters in scope) | security-reviewer |
| `docs/privacy/baseline.md` | privacy-baseline (markets, laws, data inventory, user rights) | privacy-reviewer |
| `docs/performance/budget.md` | performance-budget | architect |
| `docs/verification/code-reviews/`, `security/`, `privacy/`, `qa/` | code-review, security-review, privacy-review, qa-report | code-reviewer, security-reviewer, privacy-reviewer, qa-engineer |
| `docs/releases/YYYYMMDD/{name}.md` | release | qa-engineer |
| `docs/changelog.md` | changelog | developer |
| `docs/tooling.md` | tooling: the tool for each need and platform, gaps included | architect (each row names its owner role) |
| `docs/glossary.md` | glossary | docs-keeper |
| `docs/memory.md` | memory: the Brain's standing decisions and overrides of the standard | whoever hears the Brain |
| `docs/wolfpack/feedback/YYYYMMDD/{name}.md` | feedback: where wolfpack itself fell short | whoever finds it |
| `docs/adaptation.md` | adaptation: how the project takes the form of the installed wolfpack | adapter |
| `docs/index.md`, `docs/*/index.md`, `docs/status.md` (the board) | generated | checker |
| `docs/_templates/`, `docs/_tools/` | the installed templates and checkers: no session edits them | `check_docs.py --init` |
| `docs/_archive/` | what the project had before it took this form, with its paths | adapter |

`check_docs.py` enforces it. It needs only Python 3.

- **Form:** type, location, name, folder date equal to `created`, `created <= updated <= today`, the owner role of the type, status, required sections, line limit (the frontmatter and the Log do not count), unfilled template lines, broken links, stale research and market documents, up-to-date indexes. A flag row has 5 cells, a tool row 9. What a machine reads is in the frontmatter: an issue has `kind`, `severity` and `feature`, a decision has `feature`, a feature has `size` (required from `approved`; an `idea`, an `evaluating` or a `rejected` feature can be without it). A second review or QA run of one name on one day is `{name}-r2.md`, then `-r3`; the newest date folder, then the highest round, is the latest.
- **Stage gates:** a feature's status must be backed by documents.
  - `approved`: `Verdict: Go` (or another verdict with `, overridden by the Brain` and the decision linked), a criterion id (`AC-1`), an approved brief, an approved roadmap, a current market overview.
  - `building`: an approved, feasible technical design and no `proposed` decision for the feature. Unless `ui: no`: an approved design brief, a chosen design concept, approved foundations, an approved accessibility baseline and at least one approved design review of the feature. A later review of the built UI that asks for changes does not turn `building` red. For each key that is `required` (`security`, `privacy`, `performance`): its approved baseline or budget and the filled section of the technical design.
  - `ready` and `shipped`: an approved code review; unless `ui: no`, the latest design review approved; a passed QA report with a row for each criterion id (the Brain's exception: a `failed` report whose verdict is `Failed, overridden by the Brain`, that links an `accepted` decision of the feature, with an open issue that names each failed criterion); every flag `done`; no open issue of severity blocking or high for the feature; WCAG 2.2 criterion rows without a fail in the design review; the approved security or privacy review and the performance measurements when the key is `required`; no `to set up` tool row that these checks depend on.
  - A `shipped` feature is not judged against documents that change later (brief, baselines, tooling). Its own reviews, criteria and flags still count.
- **Other gates:** an issue of kind `bug`, `chore` or `debt` is `resolved` only with an approved code review. A release is `released` only with a result in every Readiness row. Files in `docs/_archive/` need `docs/adaptation.md`.
- **Warnings:** sentences over 25 words; estimates in people or time ("2 weeks of work"); an approved privacy baseline not re-checked for six months.

```bash
python3 docs/_tools/check_docs.py          # check, exit 1 on errors
python3 docs/_tools/check_docs.py --fix    # regenerate indexes, then check
```

`python3 <plugin>/skills/docs-system/scripts/check_docs.py --init --ci <repository>` installs the templates and the checkers, and adds a GitHub Actions workflow that runs both checks on every pull request. A `.github/workflows/docs-check.yml` that exists is the project's: `--init` does not write over it, and prints one line when its text is not wolfpack's. The session start names the plugin's path.

## Enforcement

| What | How | Mechanical? |
|------|-----|-------------|
| One checker decides | The hook and the band run the plugin's `check_docs.py` and `check_git.py`. The project's copy in `docs/_tools/` is for the project's CI | Yes |
| A project does not stay on an old wolfpack | `--init` writes the version to `docs/_tools/wolfpack.json`. The checker compares that version, and each installed file byte for byte, with the plugin's. When they differ, the `SessionStart` hook says "ADAPT FIRST" and tells the lead thread to ask the Brain. Only the Brain's words start the `adapter` agent. Until then the stop hook does not run the docs check and does not block: it tells the Brain so at each stop. Only the adapter itself is held until the install is done | The comparison and the notice: yes. To ask first is an instruction. The adaptation is the adapter's work |
| Nobody edits the installed checker and templates | The `PreToolUse` hook blocks Edit / Write in `docs/_tools/` and `docs/_templates/` for every session, the lead thread included. They change only through `check_docs.py --init` | Yes for Edit / Write. A shell write to a checker or a template shows in the byte comparison above |
| Document form and stage gates | `check_docs.py`, in the stop hook and in CI on pull requests | Yes. There is no exemption list: a document has this version's form, or it is in `docs/_archive/` |
| No finishing with a failing check | The `Stop` / `SubagentStop` hook blocks once when `check_docs.py` or `check_git.py` reports an error, crashes or gives no answer in 25 seconds. A project that is not on this version is not checked until it is adapted (the row above) | Yes, where plugin hooks run. A cloud thread does not hold a subagent on a hook block: there the lead thread's own stop is the block |
| The reviews are proven before the merge | The lead thread sets a feature to `ready` in its pull request. The docs check in that pull request's CI then proves every review, the QA report and the flags, before the merge. `shipped` is set after the merge. `ready` with `merge: brain` is on the board as "merge" for the Brain | The gate: yes. Who merges is an instruction |
| A small change does not skip the code review | An issue of kind `bug`, `chore` or `debt` is `resolved` only when the latest code review with the issue's name is `approved` | Yes. QA for an issue is not checked |
| A flag between roles does not get lost | A flag is a row of the feature's "Flags" table: date, from, for (one role, or `lead` for the lead thread), problem, a status that starts with `open` or `done` (a note may follow). The `SubagentStart` hook gives a role its open flags. `ready` and `shipped` need every flag `done` | Yes, in the hooks and CI |
| A role does not finish without its document | The `SubagentStart` hook records the time and size of each document; the `SubagentStop` hook blocks once when the role changed none. Generated files (the indexes, `docs/status.md`) do not count | Yes, where a hook block holds a subagent. A cloud thread does not hold a subagent on a hook block (tested 2026-12-03), so there the block is a message only. A document that another agent changed in the same minutes also counts |
| The lead thread does not work out the next step itself | The hook gives the lead thread the board at session start and after each role agent reports (`PostToolUse` on the Agent tool): what waits for the Brain, the blockers, and for each feature and open issue the next step with the role that supplies it | The list: yes, where plugin hooks run. Starting the named role is an instruction |
| Status board (`docs/status.md`): what only the Brain can do (decide, approve, merge), stage of each feature, blockers, open flags, debt | generated by `check_docs.py --fix`; a hand edit fails the check. `check_docs.py --board` prints the same data as JSON, read from the documents at that moment | Yes |
| Branch names (Conventional Branch 1.1.0) and commit messages (Conventional Commits 1.0.0) | `check_git.py`: the stop hook and the pull-request workflow. It judges the current branch and its commits that are not on the base branch. Only a `Branches` or `Commits` row in the overrides table of `docs/memory.md` turns a part off | Yes, after the fact: the hook blocks the session from finishing, it does not stop the commit. A server-side rule (GitHub ruleset) is the only thing that refuses a push |
| Documents-only roles stay out of the code | The `PreToolUse` hook blocks Edit / Write outside `docs/` for every role except the architect, developer, qa-engineer and adapter | Yes. Shell writes are caught when the agent stops: the hook compares the files outside `docs/` at agent start and stop (git repositories only). The hook records which roles that write code run. When one worked at the same time, the changed files can be its work: nobody is blocked and nobody is told to undo; the Brain gets a notice when the lead thread stops. With no such role, the agent is blocked, and in a cloud thread the lead thread is blocked instead when it stops |
| Team rules loaded in every session | plugin `SessionStart` hook adds a reminder | Yes, where plugin hooks run |
| The Brain's standing decisions reach every session and subagent | `SessionStart` and `SubagentStart` hooks add the text of `docs/memory.md` (first 8,000 characters) | Yes, where plugin hooks run. Writing a row when the Brain decides something is an instruction; a decision of the Brain that changes how the team works gets its row when it is `accepted` (charter rule 12) |
| Tools that are not ready are seen when work starts | `SessionStart` and `SubagentStart` hooks list the `docs/tooling.md` rows with status `gap` or `to set up` (a role sees its own rows) | Yes for the list, where plugin hooks run. Setting the tool up is an instruction |
| A feature is not `ready` while a chosen tool for its checks is not set up | `check_docs.py` stage gate: `ready` needs no `to set up` row among the tools its `ui`, `security` and `performance` keys depend on | Yes, in the stop hook and CI |
| Well-engineered, not over, not under | Charter rule 16: each part of a solution answers a named requirement of the brief, the criteria or a baseline. Whenever an approach is discussed, the team says what fits, what is over-engineering and what is under-engineering, with the requirement that decides. The technical design's "Approach" and the decision template's options carry it | No: an instruction, checked by the code-reviewer. The `fit` task of `bench/run.py` tests it |
| Who worked on what, and what it used | The hook records one row per agent run and per session in `.git/wolfpack/runs.jsonl` (role, task, branch, model, tokens, agent time); `check_docs.py --stats` prints it by role and by branch. In Claude Code 2.1.290 or later, a band above the prompt shows everything wolfpack knows about the session: the board (what waits for the Brain, blockers, open flags, tools not ready, the features in work), the lead thread (model, cost, context) and each agent live (role, model, task, tokens, cost, time) (`hooks/band.tsx`; `/wolfpack-band` hides it). The board is not read from `docs/status.md`: the band runs the plugin's `check_docs.py --board`, at session start, when an agent reports, when a turn ends, every thirty seconds while an agent works, and on its Refresh button, and it shows the time of the data. It has four tabs (Board as tiles, each figure with a button that lists the documents it counts; Agents, Features and Feedback as tables; a table shows one page that fits the band, with Prev and Next; the button with a row's number opens its document in a pane; Feedback copies the report about wolfpack itself and opens the issue form of this repository, under a warning to read every entry first) and a Compact button that makes it one line. Both count without a model, so they cost no tokens, and nothing leaves the machine | Yes, by the hook. `claude plugin test` runs the band's tests; it is run by hand, not in CI. The band shows in the terminal and the desktop app, not in `claude -p` or cloud sessions |
| The team reports where wolfpack itself fell short | `feedback` entries in `docs/wolfpack/feedback/`, listed on the board; `check_docs.py --feedback` prints one report for the maintainer | The entry's form and the board: yes. Writing an entry is an instruction. Hook blocks are recorded by the hook itself in `.git/wolfpack/blocks.jsonl`. The report leaves the project, so it prints each block message without its file paths and its quoted names |
| Security review, privacy review and performance measurement exist for the features that need them | stage gates in `check_docs.py`, from the feature's `security`, `privacy` and `performance` keys | Yes. Whether `required` or `none` is right, whether each row was really checked, and whether the privacy research is correct law, is not. Privacy output is research, not legal advice |
| The order of statuses (a status can be set out of order when its gate is met), `merge: auto` being the Brain's word, QA for an issue, who set an approval | instructions in skills and agents | No |
| Challenging ideas, asking the Brain, quality of the content | instructions in skills, agents and the Project instructions | No |

The hooks do nothing in a repository without `docs/_tools/check_docs.py`.

Writing rules follow ASD-STE100 Simplified Technical English and plain-language practice: short sentences, active voice, one word for one thing, exact values. The checker enforces length per document; the docs-keeper enforces the rest.

## Contents

```
.claude-plugin/marketplace.json
plugins/wolfpack/
  .claude-plugin/plugin.json
  agents/   product-strategist, market-hunter, domain-researcher, uxui-designer, design-reviewer,
            architect, developer, code-reviewer, security-reviewer, privacy-reviewer, qa-engineer, docs-keeper, adapter (13)
  hooks/    hooks.json, wolfpack_hook.py (session reminder and next steps from the board, "ADAPT FIRST" for a project on another version, a notice for a repository without wolfpack, role lanes, closed `docs/_tools` and `docs/_templates`, a role's open flags at its start, a document and clean checks at its stop, run statistics), test_hook.py (its tests), band.tsx (the live band), band-svg.ts (its drawing on the desktop), band.test.tsx
  types/    index.d.ts (the band's state contract)
  skills/
    team-charter/        rules: challenge ideas, never fake feasibility, communicate through documents
    feature-workflow/    stages, gates, documents per stage
    docs-system/         layout, writing rules, scripts/check_docs.py, scripts/check_git.py, and templates/ (30): brief, roadmap, reference,
                         feature, issue, decision, research, market-overview, competitor, market-report, accessibility-baseline,
                         design-foundations, design-concept, design-brief, design-review, tech-design, security-baseline,
                         privacy-baseline, performance-budget, code-review, security-review, privacy-review, qa-report, release,
                         changelog, tooling, glossary, memory, feedback, adaptation
    project-lead/        how the session that talks to the Brain leads: ideas, process, when to ask, reports, what never to do
    product-discovery/   discovery checklist
    project-adaptation/  bring an existing project, or a project on an older wolfpack, to the form of the installed wolfpack:
                         docs/adaptation.md, docs/_archive/, CLAUDE.md, debt
    market-research/     hunt procedure, evidence rules
    design-process/      concepts -> foundations -> feature design, design checklist
    security-verification/  OWASP ASVS 5.0 as the criteria list (asvs/, 345 requirements in 17 chapter tables), baseline, review, audit;
                         scripts/build_asvs.py
    toolchain/           each need gets a tool that fits the platform; the owning role chooses, sets up and reports
    self-assessment/     where wolfpack itself fell short: feedback entries the Brain sends to the maintainer
    accessibility-conformance/  WCAG 2.2 as the criteria list (86 criteria: number, name, level, link), level decided by the team;
                         scripts/build_wcag.py
    git-conventions/     Conventional Branch 1.1.0 and Conventional Commits 1.0.0; scripts in docs-system: check_git.py
    privacy-compliance/  markets -> laws (researched) -> data inventory; core checklist on the GDPR principles; review, audit
PROJECT_INSTRUCTIONS.md  one sentence to paste, only for a Project lead that works outside the repository
```

Loaded from the plugin, names are namespaced: `wolfpack:architect`, `/wolfpack:feature-workflow`.

## Setup

1. Push this folder to a GitHub repository.
2. Validate:
   ```bash
   make test      # the Python checks and tests: what CI runs
   make check     # test, then `claude plugin validate` and `claude plugin test` (the band's tests)
   ```
   CI (`.github/workflows/test.yml`) runs `make test`. The two `claude` checks are not in CI: run `make check` by hand.
3. Use it locally:
   ```bash
   claude plugin marketplace add <owner>/<repo>
   claude plugin install wolfpack@mstfcck-plugins
   ```
4. For Project cloud threads, upload the plugin as a .zip at claude.ai/customize/plugins (`make package` writes `dist/wolfpack-<version>.zip`: the contents of `plugins/wolfpack`, with `.claude-plugin/plugin.json` at the top level) and enable it. Upload a new zip after each plugin change. Cloud threads do not load plugins installed only in local settings.
5. Nothing to paste for a session that starts inside a repository: the hook tells it to load the `project-lead` skill, and the rules arrive with each plugin version. Only for a Project lead that works outside the repository: paste the one sentence of `PROJECT_INSTRUCTIONS.md` into Project settings > Memory, once. There is no form to fill in: the team reads the code and asks you, and writes the answers to `docs/product/brief.md` and `docs/memory.md`.
6. First work in each app: start the `adapter` agent. It installs the docs system; in an app that has code or documents it also runs the adaptation (see "Existing projects and updates"). Then the market hunt and the brief.

## Existing projects and updates

The **adaptation** brings a project to the form of the installed wolfpack. The `adapter` agent runs it (`project-adaptation`).

- It starts in three cases: a repository with code or documents and no wolfpack; a project on an older wolfpack (the session start says "ADAPT FIRST" and the lead thread asks you; nothing starts the adapter without your words); or you start it yourself at any time.
- The first step is mechanical: `check_docs.py --init --ci` from the plugin. It replaces `docs/_tools/` and `docs/_templates/`, writes the version to `docs/_tools/wolfpack.json`, and moves every document under `docs/` that has no type of this version to `docs/_archive/`, with its path. It deletes no document, and it does not write over a `docs-check.yml` workflow that exists; the adapter reads every change the install made outside `docs/`. On an older wolfpack it also makes every change that needs no judgement (links, renamed sections, owners, flag status words, the frontmatter keys `kind`, `severity`, `feature` and `size`), so the adapter's tokens go to the rest. It runs again when the installed files differ, and a second run changes nothing.
- What was `shipped`, `resolved` or `released` before this version is listed as `settled` in `wolfpack.json`. Its form is checked; its gates are not judged again, because nobody can make that evidence now.
- The adapter then records each archived file in `docs/adaptation.md`, corrects the links, writes the archived content into templates one file at a time, checked against the code, and reduces `CLAUDE.md` to the project's own rules. It invents no evidence. A value that changes a gate or a meaning (an issue's `kind`, a feature's `size`) is set by the document's owner role.
- You see the "Standards" table before the adapter changes those areas, and you can stop it.
- **Your own decisions are respected.** Their one place is the "Overrides of the wolfpack standard" table in `docs/memory.md`, with your words and the date. The adapter never adds, changes or removes a row there. An area you kept gets `kept: memory row N` in "Standards". A document you keep in its own form becomes a `reference` document in `docs/reference/`, with its content unchanged. A `Branches` or `Commits` row turns that part of `check_git.py` off. A decision that a checker rule makes impossible becomes a `proposed` decision for you, never a bent document. The project's own way stays where the standard says nothing: language, framework, naming, test tools, CI, deploy.
- New work waits only for the first step and a clean docs check, not for the content migration.
- The adaptation is `done` at 100%: no row waits, the docs check is clean, and the installed files are identical to the plugin's. Only then the adapter offers you the deletion of `docs/_archive/`. The deletion is optional, and only your words delete it.
- To start it by hand, say in a session: "start the adapter agent".

## Updating wolfpack

1. Install the new version of the plugin (for the Claude app: upload the new package).
2. **Start a new session.** A session loads the plugin when it starts and keeps that copy until it ends. A session that was open before the update runs the old version. `/reload-plugins` exists in the terminal only.
3. Read the band: it shows the version of the code that runs in this session, not the version you installed last. An old number means an old session.
4. In each project, the first session says "ADAPT FIRST" when the project's `docs/_tools/` and `docs/_templates/` differ from the new version. The session asks you; say "start the adapter agent". With no change of form, its first step (`check_docs.py --init`) is all the work.
5. Commit the changed `docs/_tools/` and `docs/_templates/`, so the project's CI runs the same checker.

## Cost

A team of agents spends tokens. wolfpack keeps that low in these ways:
- **Little text at start.** Every role loads the charter and the core of the docs system. The layout table, the gate table, the standards (ASVS, WCAG, the privacy checklist) and the other skills load only when the work needs them.
- **Only the roles a stage needs.** A small change (an issue) is a developer, a code review and the docs check. Design, security and privacy reviews run when the feature's keys or the changed files call for them.
- **Less code.** The developer takes the first option that fully works: nothing, what the codebase has, the platform, an installed dependency, then the minimum. Validation, error handling that prevents data loss, security and accessibility are never cut.
- **Short reports and documents.** Reports are 15 lines or fewer; every template has a line limit.
- **A small lead context.** Each request reads the whole context of its thread again, so a long lead thread costs the most. When the context of the lead thread passes each 100k tokens, the hook tells you to start a new thread: the documents hold the state, and the session start gives the next steps.
- **Short command output.** `docs/_tools/run_quiet.py <command>` prints the exit code, the failure lines and the end of a long command, and keeps the full output in a file. The `qa-engineer` runs its suites through it and stops after 150 turns.

`python3 docs/_tools/check_docs.py --stats` shows where the tokens went: by role, model and branch, with the requests and the peak context of each run.

`bench/run.py` measures it: fixed tasks on a generated sample repository (a code review, a bug fix from an issue, a tooling document, and on request a whole feature, a correction from the Brain and an oversized proposal from the Brain), run with a given copy of the plugin, with checks on the result. `bench/results.jsonl` holds the runs. The recorded results are from 0.16.0 to 0.18.0: they are historical, and say nothing about this version. It costs real money (about 2 USD for the three default tasks, 4 to 5 USD for the feature task), so run it on purpose, before and after a change to the rules:

```sh
python3 bench/run.py plugins/wolfpack my-change        # all three tasks
python3 bench/run.py --compare v0.16.0 my-change
```

## Limits to know

- The checker proves that the documents of a stage exist and have the right status. It cannot prove that the Brain really approved, or that the content is good.
- Plugin hooks run in Project cloud threads (tested 2026-12-03: the role-lane hook blocked a write in a thread). A cloud thread does not hold a subagent on a hook block. The Project lead works outside the repository, so the hooks do not apply to it; it follows the project instructions only. Whether such a lead can load the plugin's `project-lead` skill is not tested: `PROJECT_INSTRUCTIONS.md` says what to paste when it cannot.
- Market and research work needs web access; a cloud environment with restricted network access limits it.
- Agents cannot message each other; the documents and the lead thread carry the communication.
- Whether a Project thread can read and publish Claude Design artifacts is not stated in the official docs. `design-process` covers both cases.
- The writing rules are based on STE; they are not a certified STE implementation (the full specification has its own dictionary).
- Checklist thresholds are a baseline. The domain-researcher confirms current platform rules per project.

## Customizing

- A hook seems to do nothing? Read `.git/wolfpack/hook.log` in the repository: one line per hook run, with the event, the role and the exit code.
- Add your own rules to the checklists in `skills/`.
- New document type: add a template to `skills/docs-system/templates/` with `type`, `path`, `index`, `status`, `owner` (one role, or `any`), `max_lines`, then a row in the `docs-system` layout table. Change templates in the plugin only; a project gets them through `--init`.
- Change `model` per agent to balance cost and quality.
- Bump `version` in `plugin.json` on every change.

## Third-party content

`plugins/wolfpack/skills/security-verification/asvs/` holds the requirement text of the OWASP Application Security Verification Standard 5.0.0 (https://github.com/OWASP/ASVS), unchanged, split by chapter. It is licensed CC BY-SA 4.0; that licence applies to those files. `plugins/wolfpack/skills/security-verification/scripts/build_asvs.py` rebuilds them from the official CSV.

`plugins/wolfpack/skills/accessibility-conformance/wcag-2.2-criteria.md` lists the number, name and level of each WCAG 2.2 success criterion, with a link to its text at https://www.w3.org/TR/WCAG22/. Source: Web Content Accessibility Guidelines (WCAG) 2.2, https://w3c.github.io/wcag/guidelines/22/ (read 2026-12-04). Copyright World Wide Web Consortium; W3C document use rules apply; the criterion text itself is not copied. `plugins/wolfpack/skills/accessibility-conformance/scripts/build_wcag.py` rebuilds the file from a saved copy of that page.
