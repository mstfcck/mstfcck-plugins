---
name: git-conventions
description: The team's standard for git - branch names follow Conventional Branch 1.1.0 and commit messages follow Conventional Commits 1.0.0, with the mapping from features and issues to branch types and commit types, and the checker that enforces both. Use before creating a branch, writing a commit message or a pull request title, and when a project keeps its own branch or commit standard.
---
# Git conventions

Follow `team-charter`. Two public specifications are the standard. `docs/_tools/check_git.py` checks both.

## Branches: Conventional Branch 1.1.0
Source: https://conventionalbranch.org/ (read 2026-12-04).

`<type>/<description>`. The trunk branches `main`, `master` and `develop` have no prefix.

| Type | Use it for |
|---|---|
| `feature/` (or `feat/`) | a new feature |
| `bugfix/` (or `fix/`) | a bug fix |
| `hotfix/` | an urgent fix |
| `release/` | preparing a release, for example `release/v1.2.0` |
| `chore/` | work that is not product code: documents, dependencies, tooling |
| `ai/`, `claude/`, `codex/`, `copilot/`, `cursor/` | a branch an AI coding agent created |

Description: lowercase letters, digits, hyphens between words, dots (for versions). No uppercase, underscores, spaces, or other characters. No hyphen or dot at the start or the end, and no two in a row. Include the ticket number when there is one: `feature/issue-123-new-login`.

The specification's own pattern, which the checker uses:
```
^(?:main|master|develop|(?:feature|feat|bugfix|fix|hotfix|release|chore|ai|copilot|cursor|claude|codex)/[a-z0-9]+(?:\.[a-z0-9]+)*(?:-[a-z0-9]+(?:\.[a-z0-9]+)*)*)$
```

How the team picks the name:
- A feature document `{name}`: `feature/{name}`.
- An issue document `{name}` of kind bug: `fix/{name}`; urgent in production: `hotfix/{name}`.
- Documents only, adoption steps, dependencies, tooling, debt with no behavior change: `chore/{what}`.
- A release document: `release/v{version}`.
- A branch the platform already created for the thread (`claude/...`) is valid. Keep it; do not rename a branch that has an open pull request.

## Commits: Conventional Commits 1.0.0
Source: https://www.conventionalcommits.org/en/v1.0.0/ (read 2026-12-04).

```
<type>[optional scope][!]: <description>

[optional body]

[optional footer(s)]
```

From the specification:
- The type, then an optional scope in parentheses, an optional `!`, then a colon and a space, then the description.
- `feat` when the commit adds a feature. `fix` when it fixes a bug.
- The body starts one blank line after the description. Footers start one blank line after the body; each is `Token: value` or `Token #value`, and the token uses `-` for spaces.
- A breaking change has `!` before the colon, or a footer `BREAKING CHANGE: <description>`, or both.

The team's types (the specification allows others; these are the ones the checker accepts):

| Type | Use it for |
|---|---|
| `feat` | a new feature the user can see or use |
| `fix` | a bug fix |
| `docs` | documents only, `docs/` included |
| `test` | tests only |
| `refactor` | a code change with no behavior change |
| `perf` | a change that makes something measurably faster or smaller |
| `build` | build system, dependencies |
| `ci` | CI configuration |
| `style` | formatting only |
| `chore` | anything else that changes no product behavior |
| `revert` | reverting an earlier commit |

The team's additions (not part of the specification):
- One purpose per commit. If a commit fits two types, make two commits.
- Description: imperative, starts lowercase, no full stop, about 72 characters or fewer. Say what changes for the user or the code, not "update files".
- Scope: the area of the code, when it helps: `fix(parser): ...`.
- Link the work in a footer: `Refs: docs/backlog/features/YYYYMMDD/{name}.md`, or the issue document.
- A pull request title follows the same form, because a squash merge makes it the commit message.
- Keep any attribution footer the tool adds (`Co-Authored-By: ...`). It is a valid footer.

## The checker
`python3 docs/_tools/check_git.py` checks the current branch name, and the message of every commit on the branch that is not on the base branch. It does not judge commits already on the trunk, so an existing history stays as it is. It skips merge commits, `fixup!` and `squash!` commits, and git's own `Revert "..."` messages. The plugin's stop hook runs it; `check_docs.py --init --ci` adds it to the pull-request workflow.

A wrong branch name: `git branch -m <new-name>` before the first push. A wrong message on an unpushed commit: `git commit --amend`, or an interactive rebase run by the Brain. Never rewrite pushed history without the Brain's yes.

## A project that keeps its own standard
Only the Brain decides that (`project-adoption`, "Standards"). Then:
1. Add the override row to `docs/memory.md` with the Brain's words and the project's rule.
2. Create `docs/_tools/git-conventions.txt` with `branch: off`, `commit: off`, or both, one per line. The checker skips what is off.
3. Follow the project's own rule from `docs/memory.md`.
