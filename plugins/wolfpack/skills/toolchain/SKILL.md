---
name: toolchain
description: How the team chooses, sets up and records the tools a project needs - tests, UI and screenshot tests, linting, accessibility checks, security scanners, performance measurement - so that each need has a tool that fits the project's platform and stack, chosen by the responsible role without waiting for the Brain. Use when a project starts or is adopted, when a baseline names a check that no tool runs yet, when a feature brings a new platform or a new kind of check, and whenever a role finds that a tool is missing or does not fit.
---
# Toolchain

Follow `team-charter` and `docs-system`. The Brain cannot know every tool for every platform, and does not have to. The role that owns a need finds the tool, sets it up, records it in `docs/tooling.md`, and tells the Brain what it did and why. Charter rule 13 applies: decide, act, tell.

## The needs
Every project answers each of these, per platform. "Not needed", with the reason, is an answer. No answer is a gap.

| Need | Owner role |
|---|---|
| Build, and run locally | architect |
| Unit tests | developer |
| UI tests: component, screenshot, end-to-end | qa-engineer |
| Lint, format, type or static checks | developer |
| Localization check: missing and unused strings | design-reviewer |
| Accessibility check, automated | design-reviewer |
| Secret scan, dependency audit, static security analysis | security-reviewer |
| Performance measurement for each budget | qa-engineer |
| The checks above in CI | architect |

## How to choose
1. **Look at what the repository already has.** Read the build files, the test folders and the CI configuration first. A tool that is there and works stays. Do not add a second tool for a need that one already covers.
2. **Fit the platform, not the habit.** A web tool does not test a native app. Use the platform vendor's own tool where one exists, then the tool that extends the test framework the project already uses, then anything else. An Android project with screenshot tests gets its accessibility check from the Android test stack, not from a browser tool.
3. **Check it, do not remember it.** Tools change, get abandoned and get replaced. Before you choose a tool you have not verified in this project, confirm from its official documentation: it supports this platform and version, it is maintained (date of the last release), its licence, and how it runs without a screen. Ask the domain-researcher when the choice is not obvious; cite the URL and the date in the row.
4. **Prefer what runs unattended.** A check that runs from one command, in CI and in a cloud thread, is worth more than a better one that needs a person. If the only good tool needs a device or a paid service, record the manual steps for the Brain.
5. **Know its limit.** Every tool checks part of the need. Write what it cannot check; that part stays a manual or review step.
6. **Smallest set.** One tool per need per platform. Each new dependency must earn its place.

Starting points per platform, to verify, never to copy unchecked:

| Platform | Look first at |
|---|---|
| Web | the project's end-to-end test framework and an accessibility engine that plugs into it; a page audit tool for performance |
| Android | the platform's test libraries, its accessibility test framework, and the project's screenshot test tool |
| iOS, tvOS, macOS | the platform's UI test framework and its built-in accessibility audit |
| Cross-platform UI toolkits | the toolkit's own test package and its accessibility guideline checks |
| Backend, CLI, library | the language's standard test, lint and audit tools |

## When to act
Do not wait to be asked.
- **Project start or adoption:** the architect inventories the tools from the code and writes `docs/tooling.md`. Each owner role fills its rows.
- **A baseline is written** (accessibility, security, privacy, performance): its owner makes sure each check it names has a tool row. The baseline's "Tools" section links to `docs/tooling.md`.
- **A feature brings a new platform or a new kind of check:** the architect adds the rows in the technical design stage, before the build.
- **A tool is missing, broken, abandoned or does not fit:** whoever finds it sets the row to `gap` and flags the owner.

## Acting on a gap
1. The owner role chooses the tool by the rules above and writes the row: the tool, why this one, what was rejected and why, the command, what it cannot check. Status `to set up`.
2. Setting it up is a small code change: an issue document, a `chore/...` branch, a developer task of size XS or S. It needs no evaluation, design or approval from the Brain. It still gets a code review.
3. When the command runs and is in CI, set the row to `in use`.
4. Tell the Brain in the report: what was missing, what you chose and why, what it will not catch.

## Ask the Brain first only when
- the tool or service costs money, or needs an account, a licence key or a secret;
- it sends the project's code, data or screenshots to a third party;
- it replaces a tool the project already uses, or changes how the Brain builds and runs the project locally;
- its licence restricts how the product may be distributed;
- no tool fits, and the choice is between a manual step for the Brain and going without the check;
- `docs/memory.md` has a row about it.
Then it is a `proposed` decision with your recommendation. Do not set anything up before the answer.

## Rules
- A row without a command that someone has run is not `in use`.
- Never report a check as done by a tool that is not in `docs/tooling.md`.
- Never choose a tool because it is the one you know from another platform.
- A `gap` is not a failure to hide. It is on the board until someone closes it.
