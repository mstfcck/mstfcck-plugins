---
name: security-verification
description: How the team checks security - the OWASP ASVS 5.0 requirement tables as the fixed criteria list, how to pick the chapters and the level that apply, how to write the security baseline for a project, and how to review a feature or audit a whole project against them. Use before any security check, when writing or changing the security baseline, when deciding whether a feature needs a security review, and when designing anything that touches authentication, authorization, input, files, data, secrets or communication.
---
# Security verification

Follow `team-charter` and `docs-system`. This skill covers security, including the technical protection of data (ASVS V14). Whether the product may hold and use personal data, under which law, is `privacy-compliance`. The criteria list is OWASP ASVS 5.0.0. Its 345 requirements are in `${CLAUDE_SKILL_DIR}/asvs/`, one file per chapter. Every security check starts from these tables, not from memory.

## Chapters
Read only the chapters that apply. Read each of those in full.

| File in `asvs/` | Read it when the product or the change has |
|---|---|
| `V01-encoding-and-sanitization.md` | input that reaches HTML, SQL, a shell, a URL, a template, a parser or a deserializer |
| `V02-validation-and-business-logic.md` | any input; a multi-step flow; limits, quotas or money |
| `V03-web-frontend-security.md` | a browser front end: cookies, CSP, CORS, headers, cross-origin requests |
| `V04-api-and-web-service.md` | an HTTP API, GraphQL or WebSocket |
| `V05-file-handling.md` | file upload, download, storage or processing |
| `V06-authentication.md` | sign-in, passwords, MFA, recovery, an identity provider |
| `V07-session-management.md` | sessions, session tokens, sign-out, re-authentication |
| `V08-authorization.md` | roles, permissions, tenants, access to another user's data |
| `V09-self-contained-tokens.md` | JWT or another signed token |
| `V10-oauth-and-oidc.md` | OAuth or OpenID Connect, as client, resource server or provider |
| `V11-cryptography.md` | encryption, hashing, random values, keys |
| `V12-secure-communication.md` | TLS, calls between services, calls to outside services |
| `V13-configuration.md` | secrets, deploy and build configuration, backend components |
| `V14-data-protection.md` | personal or sensitive data: storage, caching, logs, retention |
| `V15-secure-coding-and-architecture.md` | dependencies, memory-unsafe code, concurrency, mass assignment |
| `V16-security-logging-and-error-handling.md` | security events, audit logs, error messages |
| `V17-webrtc.md` | WebRTC |

## Level
The Brain chooses the ASVS level for the project. The security-reviewer puts the question as one `proposed` decision with a recommended level; the Brain's answer is the frontmatter key `asvs: 1 | 2 | 3` of `docs/security/baseline.md`. Check every requirement whose `L` is at or below that level. Recommend level 2 for a product that holds personal data or accounts, level 1 for a tool with neither, level 3 only where a failure harms people or money at scale.

## The baseline (once per project, then kept current)
The security-reviewer writes `docs/security/baseline.md` from the `security-baseline` template, with the architect's facts about the system. It names the assets, the trust boundaries, the threats, the level, and for each of the 17 chapters whether it applies and why. A chapter marked "no" needs a reason a stranger can check. The Brain approves it, with its level. Re-check it when the brief changes platforms, tenancy, data or authentication.

## When a feature needs a review
A feature has `security: required` when it adds or changes any of these: authentication, sessions or authorization; input that reaches an interpreter, a query, a file path or a URL; personal or sensitive data; secrets, keys or cryptography; file upload or download; an endpoint, a webhook or a call to an outside service; a dependency; build, deploy or server configuration. Otherwise `security: none`, with the reason in the Evaluation section. When in doubt, it is required. A change that touches this list is a feature, not a small change from an issue. One exception: a development-only tool (test runner, linter, scanner) set up from a `docs/tooling.md` row is a `chore` issue even though it adds a dependency.

## Review a feature
1. Read the baseline, the feature document, the technical design ("Security"), then the diff and the code it connects to.
2. Pick the chapters: those the baseline marks as applying **and** the change touches. Read them.
3. For each requirement at or below the level, find the code that meets it or breaks it. Record one row: the ID, the result, the evidence.
   - `pass`: you saw the code, the test or the configuration. Give file and line.
   - `fail`: the requirement is not met. It becomes a finding.
   - `not applicable`: the thing the requirement is about does not exist here. A whole section may share one row ("V6.5 all: no MFA in this product").
   - `not verifiable`: it needs a running environment, a device or an account you do not have. List the exact steps for the Brain.
4. Then look beyond the list, as an attacker: the threats in the baseline, abuse of the business logic, access to another tenant's or user's data, secrets in the diff, what the new dependency brings.
5. Run the project's own scanners if it has them (secret scan, dependency audit, static analysis). Record the command and the result.
6. Write `docs/verification/security/YYYYMMDD/{name}.md` from the `security-review` template. `{name}` is the feature's name. What a professional test must confirm goes into the baseline's "For professional review" table.

## Audit a whole project
For an existing project, or before a release: do the same over every chapter the baseline marks as applying, with `{name}` = `project-audit`. Split it by chapter when the table passes the line limit, and name each part after its chapter: `project-audit-v06`, `project-audit-v08`. The docs check accepts a review name that starts with `project-audit`. Each failure becomes an issue document with kind `risk`; the Brain puts them on the roadmap.

## Rules
- **The list first.** Never report "no security problems" without the requirement table behind it.
- **No evidence, no pass.** "Looks fine" is `not verifiable`.
- **A failed requirement is a finding by itself.** Cite its ID. A finding outside the list needs the concrete attack: who, with which request or input, gets what.
- **Never weaken the baseline to pass a review.** Only the Brain accepts a risk, in a decision document; link it under "Accepted risks".
- **Not a penetration test.** This is a review of code and configuration against a standard. Say so when the risk is high enough to need a professional test.
- You write documents only. Do not fix code: each finding names the fix for the developer.
