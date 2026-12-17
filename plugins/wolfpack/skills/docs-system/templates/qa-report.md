---
type: qa-report
path: docs/verification/qa/{date}/{name}.md
index: docs/verification/index.md
status: passed | failed | incomplete
owner: qa-engineer
max_lines: 80
---
# QA report: <feature or issue>

## Verdict
<Passed | Failed | Incomplete>. Build tested: <branch or commit>.
<Passed: no row fails, and every row this environment can run was run. "Not verifiable" rows with manual steps for the Brain do not block. Failed: a row fails. Incomplete: a row that this environment can run was not run.>
<Only on the Brain's words: "Failed, overridden by the Brain." with a link to the accepted decision of this feature. The status stays `failed`, and each failed criterion keeps an open issue that names it.>
<A second run of the same name on one day is the file `{name}-r2.md`, then `-r3`. The latest one counts.>

## Results
| Criterion (AC-n) | Platform / locale | How checked | Result (pass / fail / not verifiable) | Evidence |
|---|---|---|---|---|

## Performance
<"None." with `performance: none`. Otherwise one row per budget this feature can change.>
| Budget # | Budget | Measured | Where and how | Result (pass / fail / not verifiable) |
|---|---|---|---|---|

## Manual steps for the Brain
<Exact steps for everything that could not be run here.>

## Not checked

## Issues opened
<Links to docs/backlog/issues/.>

## Log
- YYYY-MM-DD <role>: <what changed, one line>
