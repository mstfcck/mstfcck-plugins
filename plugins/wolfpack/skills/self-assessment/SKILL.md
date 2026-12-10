---
name: self-assessment
description: How the team reports where wolfpack itself got in the way or fell short - a missing, unclear or conflicting rule, a rule a role could not follow, an environment limit, a hook or check that blocked wrongly or missed something - as feedback entries the Brain can send to the plugin's maintainer. Use when work is blocked or delayed by the team's own rules or tools, when a hook or check blocks, when the Brain corrects the team, and at the end of every piece of work.
---
# Self-assessment

Follow `team-charter` and `docs-system`. wolfpack is a set of rules, templates and checks, and it has gaps. The team is the first to meet them. A gap that is worked around in silence stays a gap for every project. The purpose of an entry is one thing: that someone can change the plugin so the problem does not come back.

## When to write an entry
Write one entry from the `feedback` template, in `docs/wolfpack/feedback/YYYYMMDD/{name}.md`, when one of these happened:
- The rules did not say what to do, said it unclearly, or two rules disagreed, and it cost a decision or a delay.
- You could not follow a rule or run a required check, and you skipped it or did it by hand.
- You noticed that you, or another role, did not follow a rule. Say it; this is not blame.
- The environment stopped the work: no SDK, no network, a sandbox, a tool that cannot run in this kind of session.
- A hook or the docs check blocked you and it was wrong, or it blocked for the same cause more than once. The hook blocks for: a write outside a role's lane; a write to the installed files (`docs/_tools/`, `docs/_templates/`); a role that left no document; a failing or crashing docs check or git check; a project that is not adapted to this version.
- A check passed and the problem it exists for was there.
- **The Brain corrected the team**: "this is wrong", "you should have asked", "why did nobody do this". This is the strongest signal, because the team did not see it itself. Always write the entry, with the Brain's words.

Do not write an entry for a bug in the product (that is an issue), for a missing tool (that is a row in `docs/tooling.md`), or for something that cost nothing. One entry per cause. If an open entry has the same cause, add a line to its Log with the date and where it happened again.

## At the end of every piece of work
Ask yourself four questions. If every answer is "no", write nothing and say nothing.
1. Did I skip, shorten or do by hand anything the workflow asks for?
2. Did a rule, a template, a hook or a check slow me down without a good reason?
3. Did I have to guess because wolfpack did not say?
4. Did the Brain have to correct or remind me?

## How to write it
- **Kind** (frontmatter): `rule-missing`, `rule-unclear`, `rules-conflict`, `rule-not-followed`, `environment-limit`, `check-wrong` (blocked when it should not), `check-missed` (did not block when it should).
- **Where**: name the file of wolfpack: a skill, an agent, a template, `wolfpack_hook.py`, `check_docs.py`, `check_git.py`. If you do not know, say which stage and role.
- **What happened**: quote the rule or the message. Give the exact command and its output. Facts, not opinions.
- **Say where it can be seen.** No evidence, no entry: the rule's file and heading, the kind of document ("a feature document", not its name or path), the command and its output, or the line of `.git/wolfpack/hook.log`. Do not write what you only remember.
- **Suggested change**: one concrete change to wolfpack. "Make it better" is not a suggestion.
- **No project content, ever.** The entry leaves the project. No source code, no file or folder names of the project, no feature names, no data, no names of people, customers or the product, no secrets, no internal addresses. Cut project paths out of a command's output before you quote it. The docs check refuses an entry that names a file of the project. Describe the project in general words: "an Android TV app", "a web app with a .NET backend".
- Status `open`. It needs no approval.

## Telling the Brain
- Say it in your report, in one line per entry: what went wrong and what you did instead.
- The board (`docs/status.md`) lists the open entries.
- `python3 docs/_tools/check_docs.py --feedback` prints every open entry and the hook's blocks as one text. The Brain sends that text to the maintainer of wolfpack: the band's Feedback tab copies it and opens the issue form of the plugin's repository. After that the Brain, or a role on the Brain's word, sets the entries to `sent`; `fixed` when a new version solves it; `dropped` when it was not a problem of wolfpack.

## Rules
- Never change the plugin's files, the hook, the checker in `docs/_tools/` or a template in `docs/_templates/` to get past a problem. The hook blocks the edit. A template that does not fit is never fixed by an edit: write the entry.
- A project's own wish to work differently is not feedback. It is a row in `docs/memory.md`.
- An entry does not replace the work. Finish what you can, say what you could not.
