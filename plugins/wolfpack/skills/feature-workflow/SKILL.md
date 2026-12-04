---
name: feature-workflow
description: The team's stage-and-gate workflow for any idea, feature or change - Foundation, Evaluate, Design, Architecture, Build, Verify, Ship, Release - with which agent runs each stage, which document it leaves, and what the Brain must approve. Use when a new idea arrives and when starting, planning or continuing any piece of work.
---
# Feature workflow

Follow `team-charter` and `docs-system`. Stages run in order. A gate is passed only when its condition is true and its document exists with the right status. The Brain's approval is never assumed. The docs checker enforces the gates through the feature's `status`.

| # | Stage | Agents | Documents | Gate | Feature status after |
|---|-------|--------|-----------|------|------|
| 0 | **Foundation** (once, then kept current) | docs-keeper, market-hunter, domain-researcher, product-strategist, uxui-designer, security-reviewer, privacy-reviewer, architect | docs system; glossary; market overview and competitors; research; brief; roadmap; concepts; accessibility baseline; foundations; security baseline; privacy baseline; performance budget | Brain approved the brief (with its markets), the roadmap, the security baseline (with its ASVS level), the privacy baseline and the performance budget, and chose a design concept | - |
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
- **Every idea re-checks the brief and the market.** If the idea changes platforms, audience, markets, languages, tenancy, data, legal or accessibility, update the brief and roadmap before stage 2.
- **No UI code without stage 2.** A change with no user-facing effect has `ui: no` in its feature document and skips stage 2.
- **Small changes** (bug fix, copy fix) start from an issue document and may skip stages 2 and 3 when they do not apply. Stage 5 never skips.
- **Going back is normal.** If a later stage proves an earlier document wrong, return to that stage and correct the document. Do not patch around it.
- **Design-reviewer runs on every UI change**, not only on new features.
- **Every stage ends** with its documents written and `check_docs.py --fix` clean. Set the feature's status only when the stage's gate is passed.
- **Sizes, not time.** Agents write the code, so calendar time and head count say nothing. Size every feature, and every roadmap item, by what drives the work:

  | Size | Meaning |
  |---|---|
  | XS | One task in one thread. No design, architecture or decision needed. |
  | S | A few tasks in one thread. Known patterns. No decision for the Brain. |
  | M | All stages. Several tasks. One or two decisions, or one check on the Brain's device. |
  | L | Several areas or platforms, or an unknown that needs a spike or research. Several decisions and device checks. |
  | XL | Too large to evaluate as one thing. Split it into smaller features before it is approved. |

  The size goes up with: the number of tasks, unproven parts, platforms, decisions the Brain must make, and checks only the Brain can run. Give the size with its reason. If the Brain asks "how long", answer with the size and what the Brain must do, not with dates.
- **Accessibility.** The standard is WCAG 2.2, at least level AA, plus the level AAA criteria the product's users need (`accessibility-conformance`). The team decides the level and records it in `docs/accessibility/baseline.md`; it asks the Brain only for a conflict with a product decision, a large cost, an exception, or when the users or the law are unclear. Every feature with `ui: yes` is designed to the baseline, and its design review records the criteria one by one: on the design in stage 2, and on the built UI in stage 5.
- **Security.** Every feature has `security: required` or `security: none`; `security-verification` lists what makes it required. When in doubt, required. A required feature needs: the approved baseline, a filled "Security" section in the tech design naming the ASVS chapters it touches, and in stage 5 a security review that checks those chapters requirement by requirement. The code-reviewer still looks at security in every change, and reports a wrong `security: none` as a blocking finding.
- **Privacy.** Every feature has `privacy: required` or `privacy: none`; `privacy-compliance` lists what makes it required (new personal data, a new purpose, a new third party, a change to retention, deletion, export or consent, tracking or profiling, children or special categories, a new market). When in doubt, required. A required feature needs: the approved privacy baseline, a filled "Privacy" section in the tech design, and in stage 5 a privacy review against the core checklist and the differences per law. The data inventory is updated in the same pull request. **A new market is a brief change:** the privacy baseline is re-checked for it, with new research, before anything ships there.
- **Performance.** Every feature has `performance: required` or `performance: none`. It is required when the change adds or changes: start-up, a list or a screen that renders much data, a query or a loop over data that grows, a network call on the user's path, media, a background job, or the size of what the user downloads. A required feature needs: the approved budget, a filled "Performance" section in the tech design, and in stage 5 measurements in the QA report against the budget rows it can change. A number that only the Brain's device or a deployed environment can produce is "not verifiable", with the exact steps. No measurement, no "fast".
- **Branches and commits.** Follow `git-conventions`: the branch is `feature/{name}` for a feature and `fix/{name}` for a bug, with `{name}` from the feature or issue document; every commit message and pull request title is a Conventional Commit. `check_git.py` enforces both.
- **Merging.** The default is `merge: brain` in the feature document: no agent merges, the Brain does. The Brain can allow automatic merge for one feature or for the whole project. Then the product-strategist sets `merge: auto` and writes the Brain's words in the Log; a permission for the whole project is also a row under "Permissions" in `docs/memory.md`. With `merge: auto`, the thread that owns the pull request merges it and does not ask again, when all of these are true: the latest code review is `approved`, the latest QA report is `passed`, the latest security review is `approved` when `security: required`, the latest privacy review is `approved` when `privacy: required`, the docs check and the git check are clean, the CI checks pass, and no blocking flag is open. After the merge it sets the feature to `shipped`. If one condition is false, it does not merge; it reports which one.
- **Never bend a gate.** Do not change a status, a verdict, `ui`, `security`, `privacy`, `performance` or `merge` to make the checker pass or to merge. Only the Brain's words set `merge: auto`. If a gate blocks you, stop and report.
