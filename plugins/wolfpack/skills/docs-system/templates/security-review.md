---
type: security-review
path: docs/verification/security/{date}/{name}.md
index: docs/verification/index.md
status: approved | changes-required
owner: security-reviewer
max_lines: 200
---
# Security review: <feature or scope>

## Verdict
<Approved | Changes required>. Reviewed: <branch or PR, base>. ASVS 5.0.0 level <1 | 2 | 3>.
<A second review of the same name on one day is the file `{name}-r2.md`, then `-r3`. The latest one counts.>

## Chapters checked
<The ASVS chapters read for this change, and the chapters left out with the reason.>

## Requirements
| ASVS ID | Result (pass / fail / not applicable / not verifiable) | Evidence (file:line, test, command) |
|---|---|---|

## Findings
<"Where" is the file and line, with the ASVS ID or the threat. The concrete case is the attack: who, with what, gets what.>
| # | Severity (blocking / should fix) | Where | What goes wrong (the concrete case) | Fix | If we skip it |
|---|---|---|---|---|---|

## Scanners
<Each command that ran and its result.>

## Manual steps for the Brain
<Exact steps for every "not verifiable" row.>

## Not checked

## Log
- YYYY-MM-DD <role>: <what changed, one line>
