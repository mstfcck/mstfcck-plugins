---
type: security-baseline
path: docs/security/baseline.md
index: docs/security/index.md
status: draft | approved
owner: security-reviewer
max_lines: 120
asvs: 1 | 2 | 3
---
# Security baseline

## Assets
| Asset | Why it matters | Where it lives |
|---|---|---|

## Trust boundaries
<Who and what is trusted, and where untrusted input enters.>

## Threats
| # | Who | Wants | How | Our defence |
|---|---|---|---|---|

## Standard
OWASP ASVS 5.0.0, level <1 | 2 | 3>, because <reason>.

## Chapters
| Chapter | Applies (yes / no) | Why |
|---|---|---|
| V1 Encoding and Sanitization | | |
| V2 Validation and Business Logic | | |
| V3 Web Frontend Security | | |
| V4 API and Web Service | | |
| V5 File Handling | | |
| V6 Authentication | | |
| V7 Session Management | | |
| V8 Authorization | | |
| V9 Self-contained Tokens | | |
| V10 OAuth and OIDC | | |
| V11 Cryptography | | |
| V12 Secure Communication | | |
| V13 Configuration | | |
| V14 Data Protection | | |
| V15 Secure Coding and Architecture | | |
| V16 Security Logging and Error Handling | | |
| V17 WebRTC | | |

## Secrets and keys
<Where secrets live, who can read them, how they rotate. What must never be in the repository or the logs.>

## Tools
<The security rows of docs/tooling.md: secret scan, dependency audit, static analysis. The security-reviewer fills the gaps (`toolchain`).>

## For professional review
| Question for a security professional | Why we cannot settle it | Status (open / reviewed on DATE by WHOM) |
|---|---|---|

## Questions for the Brain
<Links to the `proposed` decisions. "None." when there are none.>

## Accepted risks
<Links to the decision documents where the Brain accepted a risk.>

## Log
- YYYY-MM-DD <role>: <what changed, one line>
