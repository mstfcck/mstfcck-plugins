---
name: feature-workflow
description: The team's stage-and-gate workflow for any idea, feature or change - Foundation, Evaluate, Design, Architecture, Build, Verify, Ship, Release - with which agent runs each stage, which document it leaves, and what the Brain must approve. Use when a new idea arrives and when starting, planning or continuing any piece of work.
---
# Feature workflow

Follow `team-charter` and `docs-system`. Stages run in order. A gate is passed only when its condition is true and its document exists with the right status. The Brain's approval is never assumed. The docs checker enforces the gates through the feature's `status`.

| # | Stage | Agents | Documents | Gate | Feature status after |
|---|-------|--------|-----------|------|------|
| 0 | **Foundation** (once, then kept current) | docs-keeper, market-hunter, domain-researcher, product-strategist, uxui-designer, security-reviewer, privacy-reviewer, architect | docs system; tooling; glossary; market overview and competitors; research; brief; roadmap; concepts; accessibility baseline; foundations; security baseline; privacy baseline; performance budget | Brain approved the brief (with its markets), the roadmap, the security baseline (with its ASVS level), the privacy baseline and the performance budget, and chose a design concept | - |
| 1 | **Evaluate** | product-strategist (+ market-hunter, domain-researcher) | feature document with verdict | Verdict is "Go" and the Brain approved the feature | `approved` |
| 2 | **Design** | uxui-designer, then design-reviewer | design brief, design artifact, design review | Review is `approved` and the Brain approved the design | `designing` |
| 3 | **Architecture** | architect | tech design, decisions, tasks in the feature document | Feasible, and the Brain approved the listed decisions | `designing` |
| 4 | **Build** | developer (one per task) | code and tests, task status, changelog line | Tests, linter, type checks pass | `building` |
| 5 | **Verify** | code-reviewer, qa-engineer, design-reviewer (if UI changed), security-reviewer (if `security: required`), privacy-reviewer (if `privacy: required`) | code review, QA report with measurements (if `performance: required`), design review, security review, privacy review, issues | No blocking finding; every criterion passes or is "not verifiable"; every measured budget is met | `verifying` |
| 6 | **Ship** | docs-keeper, then the Brain or the thread | docs check clean; PR links the feature document | Merged: by the Brain (`merge: brain`, the default) or by the thread (`merge: auto`) | `shipped` |
| 7 | **Release** (when a version goes to users) | qa-engineer (+ domain-researcher for store rules) | release document | Every readiness check passes; the Brain does the manual steps | - |

## Rules
- **Stage 0 first.** If the docs system, the market overview, the approved brief or the foundations are missing, that is the next work, whatever was asked. For an existing app, follow `project-adoption`: write the brief from the current code, migrate the old documents one at a time, and reduce `CLAUDE.md` to project facts.
- **Order inside stage 0:** docs system, then market hunt and research, then brief, then roadmap, then concepts, the accessibility baseline and foundations, then the security baseline, the privacy baseline and the performance budget. Each of these three is needed before the first feature that has its key set to `required` is built. The roadmap is built from the brief and the market evidence.
- **Verdicts:** Go / Go with changes / Needs research / No-go. Only "Go" moves on. "Go with changes": make the changes in the feature document, then evaluate again. "Needs research": request it, then evaluate again. A "No-go" the Brain overrides becomes a decision document with the accepted risk.
- **Decisions for the Brain** are decision documents with status `proposed`. `docs/decisions/index.md` is the Brain's inbox. Only the Brain's answer makes one `accepted`.
- **A product decision that is still `proposed`** blocks the build of the part it changes. If the Brain is away and said to go on, build the recommended option, keep the decision `proposed`, and list it first in the report. The feature is not `shipped` before the Brain answers.
- **Every idea re-checks the brief and the market.** If the idea changes platforms, audience, markets, languages, tenancy, data, legal or accessibility, update the brief and roadmap before stage 2.
- **UI means what a user sees, hears or touches in the product**: a screen, a voice or TV interface, an email. The text and exit codes of a command line or an API are checked in the code review, not in a design review.
- **No UI code without stage 2.** A change with no user-facing effect has `ui: no` in its feature document and skips stage 2.
- **Small changes** (bug fix, copy fix, tool set-up) start from an issue document and may skip stages 2 and 3 when they do not apply. Stage 5 never skips. A change that touches what `security-verification` or `privacy-compliance` lists as required, or a budget row, is not small: make it a feature, so that its keys and reviews apply.
- **Going back is normal.** If a later stage proves an earlier document wrong, return to that stage and correct the document. Do not patch around it.
- **Design-reviewer runs on every UI change**, not only on new features.
- **Every stage ends** with its documents written and `check_docs.py --fix` clean. The status names where the feature is: set `evaluating`, `designing`, `building` and `verifying` when that work starts, `approved` when the gate of stage 1 is passed, and `shipped` after the merge. The checker verifies that the documents of the earlier stages exist.
- **Sizes, not time.** Agents write the code, so calendar time and head count say nothing. Size every feature, and every roadmap item, by what drives the work:

  | Size | Meaning |
  |---|---|
  | XS | One task in one thread. No design, architecture or decision needed. |
  | S | A few tasks in one thread. Known patterns. No decision for the Brain. |
  | M | All stages. Several tasks. One or two decisions, or one check on the Brain's device. |
  | L | Several areas or platforms, or an unknown that needs a spike or research. Several decisions and device checks. |
  | XL | Too large to evaluate as one thing. Split it into smaller features before it is approved. |

  The size goes up with: the number of tasks, unproven parts, platforms, decisions the Brain must make, and checks only the Brain can run. Give the size with its reason. If the Brain asks "how long", answer with the size and what the Brain must do, not with dates.
- **The four keys.** Every feature has `ui`, `security`, `privacy` and `performance`. When in doubt, `required`. The owning skill says what makes each one required and what the review checks: `accessibility-conformance` (every `ui: yes` feature is designed to `docs/accessibility/baseline.md`, and its design review records the criteria in stage 2 and on the built UI in stage 5), `security-verification`, `privacy-compliance`. A `required` key needs: the approved baseline or budget, the filled section of the tech design, and in stage 5 its review, or for performance the measurements in the QA report. Performance is required when the change touches start-up, a list or screen with much data, a query or loop over data that grows, a network call on the user's path, media, a background job, or download size. A number only the Brain's device can produce is "not verifiable", with the exact steps. A new market is a brief change: re-check the privacy baseline before anything ships there. The code-reviewer reports a wrong `none` as a blocking finding.
- **Tools.** Each need (tests, lint, accessibility check, scanners, measurement) has a tool that fits the platform, in `docs/tooling.md`. The owning role chooses it and has it set up without waiting for the Brain (`toolchain`). When a report ends with `Tool actions`, start those set-up tasks (developer, `chore/...` branch) before you call the work done, and tell the Brain.
- **Branches and commits.** `feature/{name}`, `fix/{name}`, `chore/{name}`; Conventional Commits. `check_git.py` enforces both (`git-conventions`).
- **Merging.** Default `merge: brain`: no agent merges. Only the Brain's words set `merge: auto`, for one feature (written in its Log) or the whole project (a row in `docs/memory.md`). With `merge: auto` the owning thread merges without asking when the latest code review is `approved`, the QA report `passed`, each required review `approved`, the docs, git and CI checks clean, and no blocking flag open. Then it sets `shipped`. Otherwise it reports which condition is false.
- **Spend little.** Start only the roles the stage needs: an XS or S change from an issue is developer, code-reviewer, then the docs check; design, security and privacy reviews only when the keys or the changed files call for them. Give each agent the paths it needs, not a retelling. Do not re-read what a report already told you unless you must verify it.
- **Never bend a gate.** Do not change a status, a verdict, `ui`, `security`, `privacy`, `performance` or `merge` to make the checker pass or to merge. Only the Brain's words set `merge: auto`. If a gate blocks you, stop and report.
