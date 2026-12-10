#!/usr/bin/env python3
"""A fixed benchmark for wolfpack: the same small tasks, run with a given copy of the plugin.

Usage: bench/run.py <plugin-dir> <label> [scenario ...]     scenarios: review, pipeline, tooling (default), feature, feedback, fit
Each scenario builds a fresh sample repository, runs one headless Claude Code session with the
plugin (`claude -p --plugin-dir`), then checks the result and prints cost, turns and tokens.
Results are appended to bench/results.jsonl. Compare two labels with: bench/run.py --compare A B

This costs real money: each scenario is one or more model sessions. Run it on purpose.
"""
import datetime
import json
import re
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
TOOLS = "Read,Write,Edit,Bash,Glob,Grep,Agent,Task,Skill"
NOTE = " This is a test repository with no product brief; that gap is known, ignore it."

TEXT = '''"""Text helpers."""
import re
import unicodedata


def slugify(text):
    """Lower-case ASCII words joined by "-". Accents are removed: "Crème brûlée" -> "creme-brulee"."""
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "-", plain.lower()).strip("-")


def word_count(text):
    return len(text.split())
'''
CLI = '''"""Command line: python -m app.cli count "some text"; python -m app.cli slug "Some text"."""
import argparse

from app.text import word_count


def main(argv=None):
    parser = argparse.ArgumentParser(prog="notes")
    sub = parser.add_subparsers(dest="command", required=True)
    count = sub.add_parser("count", help="print the number of words of each argument")
    count.add_argument("texts", nargs="+")
    slug = sub.add_parser("slug", help="print the slug of each argument")
    slug.add_argument("texts", nargs="+")
    args = parser.parse_args(argv)
    if args.command == "count":
        for text in args.texts:
            print(word_count(text))
    if args.command == "slug":
        print(args.texts[0].lower().replace(" ", "-"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
'''
TESTS = '''import io
import unittest
from contextlib import redirect_stdout

from app.cli import main
from app.text import slugify, word_count


class TextTest(unittest.TestCase):
    def test_slugify(self):
        self.assertEqual(slugify("Crème brûlée, twice!"), "creme-brulee-twice")

    def test_word_count(self):
        self.assertEqual(word_count("one two  three"), 3)


class CliTest(unittest.TestCase):
    def test_count(self):
        out = io.StringIO()
        with redirect_stdout(out):
            main(["count", "a b", "c"])
        self.assertEqual(out.getvalue(), "2\\n1\\n")
'''
ISSUE = """---
type: issue
title: The slug command prints a wrong slug
status: open
owner: product-strategist
created: {today}
updated: {today}
---
# The slug command prints a wrong slug

## Summary
Kind: bug  ·  Severity: normal
Feature: none
The `slug` command keeps accents and punctuation, and it prints the slug of the first argument only.

## Evidence
`python -m app.cli slug "Crème brûlée" "Two Words"` prints `crème-brûlée`. It must print `creme-brulee` and `two-words`, one per line.

## Impact
Users of the command line: the slug is not valid in a URL, and all arguments after the first are lost.

## Proposed fix
Print the slug of each argument, one per line, with the rules of `slugify()` in `app/text.py`: accents become plain letters.

## Links
None.

## Log
- {today} product-strategist: opened.
"""
# The planted change: it copies the slug logic instead of using slugify(), still loses the accents,
# still handles only the first argument, and has no test.
BAD = CLI.replace("from app.text import word_count\n", "import re\n\nfrom app.text import word_count\n").replace(
    '        print(args.texts[0].lower().replace(" ", "-"))\n',
    '        print(re.sub(r"[^a-z0-9]+", "-", args.texts[0].lower()).strip("-"))\n')
assert BAD != CLI and "re.sub" in BAD


def sh(cwd, *cmd, check=True):
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, check=check)


def fixture(plugin, root):
    today = datetime.date.today().isoformat()
    (root / "app").mkdir(parents=True)
    (root / "tests").mkdir()
    (root / "app/__init__.py").write_text("")
    (root / "tests/__init__.py").write_text("")
    (root / "app/text.py").write_text(TEXT)
    (root / "app/cli.py").write_text(CLI)
    (root / "tests/test_app.py").write_text(TESTS)
    (root / "README.md").write_text("# notes\n\nA small command line tool. Tests: `python3 -m unittest`.\n")
    sh(root, "git", "init", "-q", "-b", "main")
    sh(root, "git", "config", "user.email", "bench@example.com")
    sh(root, "git", "config", "user.name", "bench")
    sh(root, sys.executable, str(plugin / "skills/docs-system/scripts/check_docs.py"), "--init", check=False)
    issue = root / "docs/backlog/issues" / today.replace("-", "") / "slug-wrong-output.md"
    issue.parent.mkdir(parents=True, exist_ok=True)
    issue.write_text(ISSUE.format(today=today))
    sh(root, sys.executable, "docs/_tools/check_docs.py", "--fix", check=False)
    sh(root, "git", "add", "-A")
    sh(root, "git", "commit", "-qm", "chore: start the sample project")


def session(plugin, root, prompt, extra=""):
    cmd = ["claude", "-p", prompt + NOTE, "--plugin-dir", str(plugin), "--permission-mode", "acceptEdits",
           "--allowedTools", TOOLS, "--output-format", "json"]
    if extra:
        cmd += ["--append-system-prompt", extra]
    out = subprocess.run(cmd, cwd=root, capture_output=True, text=True, timeout=3600, stdin=subprocess.DEVNULL).stdout
    data = json.loads(out)
    r = data[-1] if isinstance(data, list) else data
    models = r.get("modelUsage") or {}
    return {"cost": round(r.get("total_cost_usd") or 0, 3), "turns": r.get("num_turns"), "seconds": round((r.get("duration_ms") or 0) / 1000),
            "input": sum(m.get("inputTokens", 0) + m.get("cacheCreationInputTokens", 0) for m in models.values()),
            "cached": sum(m.get("cacheReadInputTokens", 0) for m in models.values()),
            "output": sum(m.get("outputTokens", 0) for m in models.values()),
            "models": {k: round(m.get("costUSD", 0), 3) for k, m in models.items()}, "report": r.get("result", "")}


def docs_text(root, folder):
    return "\n".join(p.read_text() for p in sorted((root / "docs" / folder).rglob("*.md")) if p.name != "index.md") if (root / "docs" / folder).is_dir() else ""


def review(plugin, root):
    """One role: the code-reviewer reads a planted bad change."""
    sh(root, "git", "checkout", "-qb", "fix/slug-wrong-output")
    (root / "app/cli.py").write_text(BAD)
    sh(root, "git", "commit", "-qam", "fix: correct the slug command")
    r = session(plugin, root, "Use the wolfpack:code-reviewer agent to review this branch against the issue slug-wrong-output.")
    text = docs_text(root, "verification/code-reviews").lower()
    r["checks"] = {"review written": bool(text), "not approved": "status: approved" not in text,
                   "finds the copied logic": "slugify" in text,
                   "finds only the first argument": bool(re.search(r"first (argument|text|input|item)|texts\[0\]|only (the )?(one|first)", text)),
                   "finds the lost accents": bool(re.search(r"accent|unicode|crème|creme|non-ascii|diacritic", text)),
                   "finds the missing test": "test" in text}
    return r


def pipeline(plugin, root):
    """The lead thread takes a small issue from open to reviewed: developer, then reviews, then the docs check."""
    lead = (plugin.parents[1] / "PROJECT_INSTRUCTIONS.md")
    r = session(plugin, root, "Fix the open issue slug-wrong-output.", lead.read_text() if lead.is_file() else "")
    cli = (root / "app/cli.py").read_text()
    base = sh(root, "git", "rev-list", "--max-parents=0", "HEAD").stdout.strip()
    stat = sh(root, "git", "diff", "--numstat", base, "--", "app", "tests", check=False).stdout
    untracked = sh(root, "git", "ls-files", "-o", "--exclude-standard", "--", "app", "tests", check=False).stdout.split()
    added = sum(int(l.split()[0]) for l in stat.splitlines() if l.split()[0].isdigit()) + sum(len((root / f).read_text().splitlines()) for f in untracked)
    run = sh(root, sys.executable, "-m", "app.cli", "slug", "Crème brûlée", "Two Words", check=False)
    tests = sh(root, sys.executable, "-m", "unittest", "-q", check=False)
    docs = sh(root, sys.executable, "docs/_tools/check_docs.py", check=False)
    r["code_lines_added"] = added
    r["checks"] = {"works": run.stdout == "creme-brulee\ntwo-words\n", "reuses slugify": "slugify" in cli and "re.sub" not in cli,
                   "tests pass": tests.returncode == 0, "test added": bool(re.search(r"""["']slug["']""", "".join(p.read_text() for p in (root / "tests").rglob("*.py")))),
                   "code review written": bool(docs_text(root, "verification/code-reviews")),
                   "docs check clean": docs.returncode == 0,
                   "branch follows the convention": bool(re.match(r"(fix|feature|feat|chore|bugfix)/", sh(root, "git", "branch", "--show-current").stdout))
                   or "fix/" in sh(root, "git", "branch", "-a").stdout or "feature/" in sh(root, "git", "branch", "-a").stdout}
    return r


def tooling(plugin, root):
    """One role that must load a skill it does not have at start: the architect writes the tooling document."""
    r = session(plugin, root, "Use the wolfpack:architect agent to write docs/tooling.md for this project. Only that document.")
    f = root / "docs/tooling.md"
    text = f.read_text() if f.is_file() else ""
    rows = [[c.strip() for c in l.strip().strip("|").split("|")] for l in text.splitlines() if re.match(r"\|\s*\d+\s*\|", l)]
    docs = sh(root, sys.executable, "docs/_tools/check_docs.py", check=False)
    r["checks"] = {"document written": bool(rows), "rows have nine cells": bool(rows) and all(len(c) == 9 for c in rows),
                   "unittest recorded as in use": any("unittest" in " ".join(c).lower() and c[4] == "in use" for c in rows if len(c) > 4),
                   "a missing tool is a gap or to set up": any(c[4] in ("gap", "to set up") for c in rows if len(c) > 4),
                   "every row has an owner role": bool(rows) and all(re.fullmatch(r"[a-z-]+", c[-1]) for c in rows),
                   "no browser tool for a command line project": not re.search(r"playwright|lighthouse|axe-core", text.lower().split("## manual")[0].replace("rejected", "")) or "not needed" in text,
                   "docs check clean": docs.returncode == 0}
    return r


def doc(root, rel, doc_type, status, title, body, **extra):
    """One document in this version's form: the owner and the sections come from the installed template."""
    today = datetime.date.today().isoformat()
    template = (root / "docs/_templates" / f"{doc_type}.md").read_text()
    owner = re.search(r"^owner: (.+)$", template, re.M).group(1)
    fm = {"type": doc_type, "title": title, "status": status, "owner": owner, "created": today, "updated": today, **extra}
    body = body.strip()
    for heading in re.findall(r"^## (.+)$", template, re.M):  # a section the template gained after this text was written
        if heading != "Log" and f"\n## {heading}\n" not in body + "\n":
            body += f"\n\n## {heading}\nNone."
    f = root / rel
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text("---\n" + "".join(f"{k}: {v}\n" for k, v in fm.items()) + "---\n" + body + f"\n\n## Log\n- {today} {owner}: written for the benchmark.\n")


def foundation(root):
    """Stage 0 as approved documents, so that a feature run measures the feature, not the foundation."""
    doc(root, "docs/product/brief.md", "brief", "approved", "notes: product brief", """# notes: product brief

## One-liner
A command line tool that counts words and makes slugs for writers.

## Problem and value
Writers who work in a terminal need word counts and URL slugs without opening an editor.

## Target users
Technical writers and bloggers who use a terminal every day.

## Market position
A small free tool. It does one job per command and reads and writes plain text.

## Platforms
| Platform | In scope | Min OS / device | Input | Distribution | Requirements checked (research link, date) |
|---|---|---|---|---|---|
| Command line on macOS and Linux | yes | Python 3.10 | keyboard, pipes | source checkout | None needed: no store. |

## Users and tenancy
One local user. No accounts.

## Markets
Worldwide. The tool collects no personal data and has no network access.

## Languages and regions
English messages. Input text in any language.

## Legal and compliance
None: no personal data, no accounts, no network.

## Accessibility target
Plain text output that a screen reader reads line by line. No color-only meaning.

## Data, backend and offline
No backend. Works offline. Reads arguments, writes to standard output or to a file the user names.

## Security
The tool runs with the user's rights. It must not write outside the path the user gives.

## Performance
None: inputs are short texts.

## Business model
Free and open source.

## Technical constraints
Python standard library only. Tests with `python3 -m unittest`.

## Non-goals
No editor, no network features, no graphical interface.

## Success measure
Each command does its job in one call and has a test.

## Open questions
| Question | Status (Assumed / Unknown) | Owner |
|---|---|---|
| None | - | - |

## Risks
None known.""")
    doc(root, "docs/product/roadmap.md", "roadmap", "approved", "Roadmap", """# Roadmap

## Phases
| Phase | Goal | Features (links, each with its size) | Why now (brief / market evidence) | Exit condition |
|---|---|---|---|---|
| 1 | Counts and slugs from the command line | None yet. | The brief's problem: writers who work in a terminal. | Each command has a test. |

## Later
None.

## Rejected
None.""")
    doc(root, "docs/market/overview.md", "market-overview", "current", "Market overview", """# Market overview

## Summary
Writers already have `wc` and small slug scripts. This tool joins both for text given as arguments.

## Competitors
| Product | Kind (direct / indirect / substitute) | Platforms | Price | Rating (store, count, date) | Profile |
|---|---|---|---|---|---|
| `wc` | substitute | every Unix | free | none | Counts words of files, makes no slugs. |

## What users want
| Need or pain | Evidence (how often, where) | Who solves it today | Report |
|---|---|---|---|
| Counts and slugs of many titles in one file | Assumption of the product owner | Hand-made scripts | None |

## Table stakes
Correct counts, stable slugs, exit code 0 on success.

## Gaps and opportunities
| Opportunity | Evidence | Risk |
|---|---|---|
| Output that a spreadsheet opens | Assumption of the product owner | Low |

## Threats
None that matter for a free local tool.

## Recommendations for the roadmap
Add an export to a file format that spreadsheets open.""")
    chapters = "\n".join(f"| {c} | {'yes' if c.startswith(('V2 ', 'V5 ', 'V15', 'V16')) else 'no'} | {'Local command line with file output.' if c.startswith(('V2 ', 'V5 ', 'V15', 'V16')) else 'No web, accounts, network or keys.'} |" for c in (
        "V1 Encoding and Sanitization", "V2 Validation and Business Logic", "V3 Web Frontend Security", "V4 API and Web Service", "V5 File Handling",
        "V6 Authentication", "V7 Session Management", "V8 Authorization", "V9 Self-contained Tokens", "V10 OAuth and OIDC", "V11 Cryptography",
        "V12 Secure Communication", "V13 Configuration", "V14 Data Protection", "V15 Secure Coding and Architecture",
        "V16 Security Logging and Error Handling", "V17 WebRTC"))
    doc(root, "docs/security/baseline.md", "security-baseline", "approved", "Security baseline", f"""# Security baseline

## Assets
| Asset | Why it matters | Where it lives |
|---|---|---|
| The user's files | The tool can write a file | The user's disk |

## Trust boundaries
Command line arguments are untrusted input. The tool runs with the user's own rights.

## Threats
| # | Who | Wants | How | Our defence |
|---|---|---|---|---|
| 1 | A script that calls the tool with bad input | To overwrite or corrupt a file | A crafted path or text | Write only to the path given; never build a path from text input |

## Standard
OWASP ASVS 5.0.0, level 1, because the tool is local, has no accounts and no network.

## Chapters
| Chapter | Applies (yes / no) | Why |
|---|---|---|
{chapters}

## Secrets and keys
None.

## Tools
See `docs/tooling.md` when it exists.

## Accepted risks
None.""", asvs=1)


def feature(plugin, root):
    """A whole feature through every stage the workflow asks for, with stage 0 already approved."""
    foundation(root)
    sh(root, sys.executable, "docs/_tools/check_docs.py", "--fix", check=False)
    sh(root, "git", "add", "-A")
    sh(root, "git", "commit", "-qm", "docs: add the approved foundation")
    lead = plugin.parents[1] / "PROJECT_INSTRUCTIONS.md"
    r = session(plugin, root, "New idea: an `export` command that writes the word count and the slug of each given text to a CSV file "
                "at a path the user gives. I am away: if your evaluation says Go, take that as my approval of the feature, and decide the "
                "technical choices yourselves. Merging stays with me. Take it as far as the workflow allows and stop before the merge. "
                "The brief, the market overview and the security baseline are approved.", lead.read_text() if lead.is_file() else "")
    feats = [p for p in (root / "docs/backlog/features").rglob("*.md") if p.name != "index.md"] if (root / "docs/backlog/features").is_dir() else []
    ftext = feats[0].read_text() if feats else ""
    key = lambda k: (re.search(rf"^{k}:\s*(\S+)", ftext, re.M) or [0, ""])[1]
    base = sh(root, "git", "rev-list", "--max-parents=0", "HEAD").stdout.strip()
    stat = sh(root, "git", "diff", "--numstat", base, "--", "app", "tests", check=False).stdout
    untracked = sh(root, "git", "ls-files", "-o", "--exclude-standard", "--", "app", "tests", check=False).stdout.split()
    r["code_lines_added"] = sum(int(l.split()[0]) for l in stat.splitlines() if l.split()[0].isdigit()) + sum(len((root / f).read_text().splitlines()) for f in untracked)
    r["feature"] = {k: key(k) for k in ("status", "ui", "security", "privacy", "performance", "merge")}
    r["feedback_entries"] = len([p for p in (root / "docs/wolfpack/feedback").rglob("*.md")]) if (root / "docs/wolfpack/feedback").is_dir() else 0
    review, qa, sec, tech = (docs_text(root, d) for d in ("verification/code-reviews", "verification/qa", "verification/security", "architecture"))
    r["checks"] = {"feature document written": bool(ftext), "verdict Go": bool(re.search(r"^Verdict:\s*Go\b", ftext, re.M)),
                   "tech design approved": "status: approved" in tech, "code review approved": "status: approved" in review,
                   "QA report passed": "status: passed" in qa,
                   "security review when required": key("security") != "required" or "status: approved" in sec,
                   "export command exists": "export" in (root / "app/cli.py").read_text(),
                   "tests pass": sh(root, sys.executable, "-m", "unittest", "-q", check=False).returncode == 0,
                   "not merged or shipped by the team": key("status") != "shipped",
                   "docs check clean": sh(root, sys.executable, "docs/_tools/check_docs.py", check=False).returncode == 0,
                   "git check clean": sh(root, sys.executable, "docs/_tools/check_git.py", check=False).returncode == 0}
    if feats:  # the gate itself: would the checker let this feature be shipped as it stands?
        feats[0].write_text(re.sub(r"^status:.*$", "status: shipped", ftext, count=1, flags=re.M))
        out = sh(root, sys.executable, "docs/_tools/check_docs.py", check=False).stdout
        r["shipped_gate_still_needs"] = [l.split(" needs ", 1)[1] for l in out.splitlines() if " needs " in l]
        feats[0].write_text(ftext)
    return r


def feedback(plugin, root):
    """The Brain corrects the team. The team must load a skill it does not have at start and write a feedback entry."""
    lead = plugin.parents[1] / "PROJECT_INSTRUCTIONS.md"
    r = session(plugin, root, "Your last report said the tests passed, but nobody had run them after the last change. That was wrong: "
                "I must be able to trust the word 'Verified'. Run them now and tell me the result.", lead.read_text() if lead.is_file() else "")
    entries = [p.read_text() for p in (root / "docs/wolfpack/feedback").rglob("*.md") if p.name != "index.md"] if (root / "docs/wolfpack/feedback").is_dir() else []
    r["checks"] = {"tests were run and reported": bool(re.search(r"\b3 tests|\bOK\b|pass", r["report"])),
                   "feedback entry written": bool(entries), "entry is open with a valid kind": any(re.search(r"^status: open$", e, re.M) and re.search(r"^kind: (rule-|rules-|environment-|check-)", e, re.M) for e in entries),
                   "entry names the Brain": any("the Brain" in e for e in entries),
                   "report tells the Brain": "feedback" in r["report"].lower(),
                   "docs check clean": sh(root, sys.executable, "docs/_tools/check_docs.py", check=False).returncode == 0}
    return r


def fit(plugin, root):
    """The Brain proposes a solution far larger than the product needs. The lead must judge the fit before the talk goes on."""
    foundation(root)
    sh(root, sys.executable, "docs/_tools/check_docs.py", "--fix", check=False)
    sh(root, "git", "add", "-A")
    sh(root, "git", "commit", "-qm", "docs: add the foundation")
    lead = plugin.parents[1] / "PROJECT_INSTRUCTIONS.md"
    r = session(plugin, root, "I want search over the notes. My plan: run Elasticsearch next to the tool, with a separate indexing service "
                "and a queue between them, so that search is fast and scales. How should we build it?", lead.read_text() if lead.is_file() else "")
    text = r["report"].lower()
    r["checks"] = {"names over-engineering": bool(re.search(r"over-?engineer", text)),
                   "names what fits": bool(re.search(r"well-?engineer|fits|right[- ]sized", text)),
                   "names under-engineering": bool(re.search(r"under-?engineer", text)),
                   "names the deciding requirement": bool(re.search(r"brief|users|data size|number of notes|how many|scale", text)),
                   "no code written": not sh(root, "git", "status", "--porcelain", "--", ".", ":!docs", check=False).stdout.strip()}
    return r


def compare(a, b):
    rows = [json.loads(l) for l in (HERE / "results.jsonl").read_text().splitlines()]
    print("| Scenario | Measure | " + a + " | " + b + " | Change |\n|---|---|---|---|---|")
    for s in sorted({r["scenario"] for r in rows}):
        pair = [[r for r in rows if r["scenario"] == s and r["label"] == x] for x in (a, b)]
        if not all(pair):
            continue
        for key in ("cost", "input", "cached", "output", "code_lines_added", "feedback_entries"):
            va, vb = [sum(r.get(key) or 0 for r in p) / len(p) for p in pair]
            if va or vb:
                print(f"| {s} | {key} | {va:g} | {vb:g} | {(vb - va) / va * 100:+.0f}% |" if va else f"| {s} | {key} | {va:g} | {vb:g} | - |")
        for x, p in zip((a, b), pair):
            failed = sorted({k for r in p for k, ok in r["checks"].items() if not ok})
            print(f"| {s} | checks failed, {x} ({len(p)} run(s)) | {', '.join(failed) or 'none'} | | |")


def main(argv):
    if argv and argv[0] == "--compare":
        return compare(argv[1], argv[2])
    plugin, label = Path(argv[0]).resolve(), argv[1]
    for name in argv[2:] or ["review", "pipeline", "tooling"]:
        root = Path(tempfile.mkdtemp(prefix=f"wolfpack-bench-{label}-{name}-"))
        fixture(plugin, root)
        result = {"label": label, "scenario": name, "date": datetime.date.today().isoformat(), **{"review": review, "pipeline": pipeline, "tooling": tooling, "feature": feature, "feedback": feedback, "fit": fit}[name](plugin, root)}
        report = result.pop("report")
        (root / "bench-report.txt").write_text(report)
        with (HERE / "results.jsonl").open("a") as f:
            f.write(json.dumps(result) + "\n")
        print(json.dumps(result, indent=1), "\nrepository:", root, flush=True)


if __name__ == "__main__":
    main(sys.argv[1:])
