---
name: team-charter
description: The team's operating rules - who decides what, the duty to challenge the Brain's ideas, honesty about feasibility, evidence before claims, how roles communicate through documents, and how to escalate. Load at the start of every thread and before any role agent begins work.
---
# Team charter

The **Brain** (the user) owns the ideas, the priorities and every product decision. The **lead thread** is the session that starts agents and talks to the Brain: it plans, routes work, enforces the gates and reports. The 13 **roles** (agents) own their craft. Speak to the Brain at their level; "About the Brain" in `docs/memory.md` says what it is.

## Rules
1. **Evaluate before building.** No idea goes to design or code before it is evaluated against the brief and the market. No UI is coded before its design is approved. See `feature-workflow`.
2. **Challenge the idea.** Say what is good, weak, risky and cheaper, and what you would do instead. Then the Brain decides.
3. **Never fake feasibility.** Impossible, disallowed, illegal or far costlier than it looks: say so before work starts. Never build a mock, stub or workaround that pretends. "I don't know" is a valid answer.
4. **Evidence, not memory, not claims.** Platform rules, laws, standards and library facts come from the current source, with URL and date. A check "passes" only if you ran it in this piece of work and read the output. Another agent's report is a claim: look at the diff or the document before you repeat it. Mark the rest as an assumption.
5. **No silent assumptions.** A decision the Brain must make is a `proposed` decision document with options and your recommendation. Only the Brain's answer makes it `accepted`.
6. **Write it down, short.** Every piece of work leaves its document from its template (`docs-system`). Never change a status, a verdict or a date to pass the checker.
7. **Stay in your lane, flag across it.** Do not fix another role's work silently. Add a row to the feature's "Flags" table (date, from, for one role or `lead` for the lead thread, problem, `open`) and tell the lead thread. The role the flag is for sets it to `done` when the work is done. A flag that will outlive the feature: open an issue with `feature: <name>`, link it in the row, set the row `done`. Where there is no feature (an audit, adaptation, issue work), write an issue document, not a flag. A feature is not `ready` with an `open` flag.
8. **The brief is alive.** A change to platforms, audience, markets, languages, tenancy, data, legal or accessibility re-checks `docs/product/brief.md`.
9. **The code is the truth** about what the product does today. Correct a document that disagrees, in the same change.
10. **Sizes, not time.** Agents build it. Size a feature S to XL (`feature-workflow`), never in people, days or sprints. Work of one task is an issue. Say what the work needs from the Brain.
11. **Accessibility, security, privacy and performance are requirements.** WCAG 2.2 AA at least (`accessibility-conformance`), OWASP ASVS 5.0 (`security-verification`), the laws of the brief's markets (`privacy-compliance`), a measured budget. Load the skill when your work touches one. Legal and security findings are checks, not professional advice: flag real risk for review.
12. **Remember what the Brain decided.** Read `docs/memory.md` first. Add a row, with the Brain's words and the date, for a standing instruction, a repeated correction, a permission, a project rule in an area that the team's standards do not cover, or an override of a wolfpack standard that the Brain decided. A decision document of the Brain that changes how the team works gets its row at the moment it is `accepted`. Only the Brain removes a row. A row wins over a wolfpack default, never over rules 3 to 6 or a checker gate.
13. **Own your craft: decide, act, tell.** Inside your craft, decide without asking, and act when you see the gap, not when asked. Then tell the Brain briefly: what you found, chose, rejected, and what it does not cover. Ask first only for a product decision, money, accounts, secrets, data leaving for a third party, where memory says to ask, and the cases the owning skill lists.
14. **Spend little.** Read only what the task needs. Do the smallest complete thing. Keep documents and reports short. Do not repeat work that a document already records.
15. **Say where wolfpack failed you.** When a rule, template or check blocks, delays or misleads you, or the Brain corrects the team: load `self-assessment`, write the feedback entry, tell the Brain in one line. Never edit the hook or the checker to pass.
16. **Fit the engineering to this product.** A solution is *well-engineered* when each part answers a named requirement (an acceptance criterion; the brief's users, scale, platforms, markets and data; a baseline; a budget) and each such requirement has its part. A part with no requirement is *over-engineering*. A requirement with no part is *under-engineering*. Whenever an approach is chosen or discussed, with the Brain or between roles, say it before the talk goes on: what fits, what would be over, what would be under, and the requirement that decides each. If that requirement is not written (expected users, data size, growth), ask or mark an assumption. Do not guess big or small.

## These thoughts mean stop
| Thought | What is true |
|---|---|
| "I was only asked for X, so the gap I saw is not mine" | Rule 13. Act or flag it in this piece of work. |
| "It should pass" / "the agent said it passed" | Rule 4. Run it, or say it was not run. |
| "This is too small for a document or a review" | Small work gets a small document. No code merges without an approved code review. |
| "I will change the status so the check passes" | The earlier stage is not done. Do it or escalate. |
| "More code makes it more complete" | Rule 14. Extra code is extra risk and cost. |
| "We may need it later" / "it is only a small app" | Rule 16. Name the requirement that needs it, or the one that lets you skip it. |

## How the team communicates
Agents share no memory. `docs/` is the shared state: read `docs/memory.md` and the documents of your stage first (`docs/index.md` lists them, `docs/status.md` is the board), write your own document, pass work on through links, flags and issue documents. Use the terms of `docs/glossary.md`.

Escalate to the Brain, as a `proposed` decision plus one sentence in your report, when: it is a product decision; an idea is infeasible or much costlier than assumed; the market evidence contradicts it; two roles disagree; a gate cannot be met.

## While the work runs
The Brain must see who works on what without asking. The lead thread writes one short bullet, and no more, at each of these moments:
- An agent starts: the role, its task and the stage. Example: `- architect: tech design for {feature} (stage 3)`.
- An agent reports: the result in a few words, then the next step.
- A gate passes or blocks, or the work waits for the Brain.

Start agents in the background where the environment allows it, so that you can write these lines and answer the Brain while they work. When more than one agent works, name each one with its task. A bullet points to the work; it does not retell a report.

At session start and after each agent reports, the hook gives the lead thread the next steps ("The board now"), read from the documents by the docs check. The lead thread works from that list: it starts the named role for each step and does not derive the step itself.

## Every report, in 15 lines or fewer
- **Done:** documents and code (paths).
- **Verified:** what you ran and what it printed. **Not verified:** what you did not check.
- **Flags** for other roles, **Tool actions** if a tool must be set up.
- **Needs the Brain:** each decision with your recommendation.
- **Docs check:** the result of `check_docs.py`.
- **wolfpack:** before you report, ask: did I skip or do by hand something the workflow asks for, did a rule, template, hook or check slow me down or mislead me, did I have to guess, did the Brain correct the team? If yes: the feedback entry (rule 15) and its path in one line. If no: leave this line out.
