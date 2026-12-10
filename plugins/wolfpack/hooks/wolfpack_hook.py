#!/usr/bin/env python3
"""wolfpack hooks. Usage: wolfpack_hook.py session-start | pre-tool | subagent-start | stop  (hook JSON on stdin).

Does nothing unless the working directory is inside a repository that has the
wolfpack docs system (docs/_tools/check_docs.py). Never fails a session on its own errors.
"""
import contextlib
import datetime
import io
import json
import subprocess
import sys
import tempfile
from pathlib import Path

ROLES = {"product-strategist", "market-hunter", "domain-researcher", "uxui-designer", "design-reviewer",
         "architect", "developer", "code-reviewer", "security-reviewer", "privacy-reviewer", "qa-engineer", "docs-keeper"}
# Roles that write documents only. The architect (spikes), developer and qa-engineer (tests) write code.
DOCS_ONLY = ROLES - {"architect", "developer", "qa-engineer"}
# The band and the hook read the board with the plugin's own checker, so an old copy in a project cannot give old figures.
CHECKER = Path(__file__).resolve().parents[1] / "skills" / "docs-system" / "scripts" / "check_docs.py"
REMINDER = """wolfpack is active in this repository.
- Load the `team-charter` and `docs-system` skills before you work. Follow `feature-workflow`.
- The user is the Brain. Evaluate and challenge an idea before design or code. Never fake feasibility.
- Every piece of work leaves its document from its template under docs/.
- Before you finish: python3 docs/_tools/check_docs.py --fix must report no errors.
- docs/status.md is the board: what waits for the Brain, where each feature is, what blocks.
- docs/memory.md holds the Brain's standing decisions. A row there wins over a wolfpack default.
- Branches follow Conventional Branch (feature/..., fix/..., chore/...), commits follow Conventional Commits (feat: ..., fix: ...).
- When wolfpack itself blocks, delays or misleads you, or the Brain corrects the team: write a feedback entry (`self-assessment`)."""
FEEDBACK = "\nIf this block is wrong, or the same block came before, write a feedback entry (`self-assessment` skill)."


def version():
    try:
        return json.loads((Path(__file__).resolve().parents[1] / ".claude-plugin" / "plugin.json").read_text())["version"]
    except Exception:
        return "unknown"


def memory(root):
    """docs/memory.md, so every session and subagent starts with the Brain's standing decisions."""
    f = root / "docs" / "memory.md"
    text = f.read_text(encoding="utf-8") if f.is_file() else ""
    if not text.startswith("---\ntype: memory\n"):
        return ""
    return "\n\nThe Brain's standing decisions (docs/memory.md):\n" + text.split("---\n", 2)[-1].strip()[:8000]


def tooling(root, role):
    """Tool rows that are not ready, so the gap is seen when the work starts, not after it."""
    f = root / "docs" / "tooling.md"
    text = f.read_text(encoding="utf-8") if f.is_file() else ""
    rows = []
    for line in text.split("\n## Tools", 1)[-1].split("\n## ", 1)[0].splitlines():
        c = [x.strip() for x in line.strip().strip("|").split("|")]
        if len(c) >= 9 and c[4] in ("gap", "to set up") and (role not in ROLES or c[-1] == role):
            rows.append(f"- row {c[0]}, {c[4]}: {c[1]} on {c[2]} (owner: {c[-1]})")
    if not rows:
        return ""
    return ("\n\nTools not ready (docs/tooling.md):\n" + "\n".join(rows[:15])
            + "\nWhen the work needs one of these checks, do not only note it. Follow `toolchain`: the owner chooses the tool, "
              "a developer task sets it up in the same piece of work, and the Brain is told. "
              "A role that cannot set it up ends its report with a `Tool actions` list, and the lead thread then starts "
              "the set-up task itself without asking the Brain (size XS or S, no cost, no secret, nothing sent to a third party). "
              "A narrow request is not a reason to leave the gap open.")


def stale(root):
    """The project's copy of the checker, when it is not this version's: the newer gates do not run there until it is updated."""
    mine = root / "docs" / "_tools" / "check_docs.py"
    if not CHECKER.is_file() or mine.read_bytes() == CHECKER.read_bytes():
        return ""
    return (f"\n- docs/_tools/check_docs.py is not the checker of wolfpack {version()}: its newer checks do not run here. "
            f"Update it with `python3 \"{CHECKER}\" --init`, fix what it reports, and say so in your report.")


def flags_for(root, role):
    """Open flags for this role, so a flag reaches its owner when the owner starts, not when someone remembers it."""
    try:
        out = subprocess.run([sys.executable, str(CHECKER), "--board", str(root)], capture_output=True, text=True, timeout=8).stdout
        rows = [f"- {x['title']} (docs/{x['path']}): {x['what']}" for x in json.loads(out)["flags"] if x.get("role") == role]
    except Exception:  # an old project, or no answer in time: the agent starts without the list
        return ""
    if not rows:
        return ""
    return ("\n\nOpen flags for you:\n" + "\n".join(rows[:15])
            + "\nDo the ones that belong to your task and set their row to `done`. Name the others in your report.")


def docs_state(root):
    """Each document with its time and size, to see at the stop whether the agent left a document."""
    return {f.relative_to(root).as_posix(): [f.stat().st_mtime_ns, f.stat().st_size] for f in (root / "docs").rglob("*.md")}


def find_root(cwd):
    for d in [Path(cwd), *Path(cwd).parents]:
        if (d / "docs" / "_tools" / "check_docs.py").is_file():
            return d
    # A cloud thread starts one level above the repository, so look one level down too.
    for d in sorted(Path(cwd).glob("*/docs/_tools/check_docs.py")):
        return d.parents[2]
    return None


def state_dir(root):
    """Where the hook keeps its snapshots and its log: inside .git, so it is never committed."""
    d = root / ".git" / "wolfpack" if (root / ".git").is_dir() else Path(tempfile.gettempdir()) / "wolfpack"
    d.mkdir(parents=True, exist_ok=True)
    return d


def log(root, text):
    """One line per hook run in .git/wolfpack/hook.log, to answer "why did the hook do nothing?"."""
    f = state_dir(root) / "hook.log"
    old = f.read_text(encoding="utf-8")[-50_000:] if f.is_file() else ""
    f.write_text(old + f"{datetime.datetime.now().isoformat(timespec='seconds')} {text}\n", encoding="utf-8")


def outside_docs(root):
    """Changed files outside docs/, as a set of git status and numstat lines. Empty if not a git repository."""
    # shortcut: a second edit to an untracked file is not seen, hash file contents if that matters
    out = set()
    for cmd in (["status", "--porcelain", "-uall"], ["diff", "HEAD", "--numstat"]):
        r = subprocess.run(["git", "-C", str(root), *cmd, "--", ".", ":!docs"], capture_output=True, text=True, timeout=10)
        if r.returncode:
            log(root, f"git {cmd[0]} failed ({r.returncode}): {r.stderr.strip()[:200]}")
        out.update(l for l in r.stdout.splitlines() if l.strip())
    return out


def spent(path):
    """Token totals of one transcript. One answer of the model can take several lines: count each message once."""
    seen = {}
    with open(path, encoding="utf-8", errors="replace") as f:
        for line in f:
            if '"usage"' not in line:
                continue
            try:
                d = json.loads(line)
            except ValueError:
                continue
            m = d.get("message") or {}
            if d.get("type") == "assistant" and isinstance(m.get("usage"), dict):
                seen[m.get("id") or d.get("uuid")] = (m.get("model") or "", m["usage"], d.get("timestamp") or "")
    if not seen:
        return None
    keys = {"in": "input_tokens", "cache_write": "cache_creation_input_tokens", "cache_read": "cache_read_input_tokens", "out": "output_tokens"}
    row = {k: sum(int(u.get(v) or 0) for _, u, _ in seen.values()) for k, v in keys.items()}
    times = sorted(ts for _, _, ts in seen.values() if ts)
    if len(times) > 1:
        row["seconds"] = round((datetime.datetime.fromisoformat(times[-1].replace("Z", "+00:00"))
                                - datetime.datetime.fromisoformat(times[0].replace("Z", "+00:00"))).total_seconds())
    row["model"] = max({m for m, _, _ in seen.values()}, key=lambda m: sum(1 for x, _, _ in seen.values() if x == m))
    return row


def record(root, data, role):
    """One row per agent run and one per lead session in .git/wolfpack/runs.jsonl: who worked, on what, how many tokens.
    The hook counts; no model reads this, so it costs no tokens. `check_docs.py --stats` prints it."""
    main_log, agent = data.get("transcript_path") or "", data.get("agent_id") or ""
    path = Path(data.get("agent_transcript_path") or (Path(main_log).with_suffix("") / "subagents" / f"agent-{agent}.jsonl")) if agent else Path(main_log)
    if not path.is_file():
        return
    row = spent(path)
    if not row:
        return
    if not agent:
        row.pop("seconds", None)  # a session's span is the Brain's time, not agent time
    task = ""
    meta = path.with_name(path.stem + ".meta.json")
    if agent and meta.is_file():
        task = str(json.loads(meta.read_text(encoding="utf-8")).get("description") or "")[:80]
    branch = subprocess.run(["git", "-C", str(root), "rev-parse", "--abbrev-ref", "HEAD"], capture_output=True, text=True, timeout=5).stdout.strip()
    row = {"date": datetime.date.today().isoformat(), "session": data.get("session_id") or "", "agent": agent, "role": role or "lead",
           "task": task, "branch": branch, "version": version(), **row}
    f = state_dir(root) / "runs.jsonl"
    old = [l for l in (f.read_text(encoding="utf-8").splitlines() if f.is_file() else [])
           if not (f'"session": "{row["session"]}"' in l and f'"agent": "{agent}"' in l)]  # a resumed run replaces its row
    f.write_text("\n".join(old[-5000:] + [json.dumps(row)]) + "\n", encoding="utf-8")


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    data = json.load(sys.stdin)
    tool_input = data.get("tool_input") or {}
    target = tool_input.get("file_path") or tool_input.get("notebook_path") or ""
    path = Path(target) if Path(target).is_absolute() else Path(data.get("cwd") or ".") / target
    # For a write, the file decides which repository applies, not the shell's directory.
    root = find_root(path.parent if target else data.get("cwd") or ".")
    if not root:
        return 0
    role = (data.get("agent_type") or "").split(":")[-1]
    snap = state_dir(root) / f"agent-{data.get('agent_id')}.json"
    before = state_dir(root) / f"docs-{data.get('agent_id')}.json"
    if mode == "stop":
        try:
            record(root, data, role)
        except Exception as e:  # statistics never stop the work
            log(root, f"record skipped: {e}")
    said = io.StringIO()
    with contextlib.redirect_stderr(said):
        code = act(mode, data, root, role, path, target, snap, before)
    if code == 2:
        # Every block is recorded, so the feedback report does not depend on what an agent remembers.
        with (state_dir(root) / "blocks.jsonl").open("a", encoding="utf-8") as f:
            f.write(json.dumps({"date": datetime.date.today().isoformat(), "mode": mode, "role": role or "lead",
                                "version": version(), "message": said.getvalue().strip()[:600]}) + "\n")
        print(said.getvalue().rstrip() + FEEDBACK, file=sys.stderr)
    elif said.getvalue():
        print(said.getvalue(), end="", file=sys.stderr)
    log(root, f"{mode} event={data.get('hook_event_name')} role={role or '-'} agent_id={data.get('agent_id') or '-'} "
              f"cwd={data.get('cwd')} snapshot={'yes' if snap.is_file() else 'no'} exit={code}")
    return code


def act(mode, data, root, role, path, target, snap, before):
    if mode == "session-start":
        print(REMINDER + f"\n- wolfpack version: {version()}" + stale(root) + memory(root) + tooling(root, role))
    elif mode == "pre-tool" and role in DOCS_ONLY:
        if (root / "docs").resolve() not in [path.resolve(), *path.resolve().parents]:
            print(f"wolfpack: the {role} writes documents under docs/ only, not {target}. "
                  "Add a flag or an issue document for the role that owns this file.", file=sys.stderr)
            return 2
    elif mode == "subagent-start":
        if role in DOCS_ONLY and data.get("agent_id"):
            snap.write_text(json.dumps(sorted(outside_docs(root))))
        if role in ROLES and data.get("agent_id"):
            before.write_text(json.dumps(docs_state(root)))
        # The session-start text does not reach subagents. The team's own roles preload the skills, so they get the memory only.
        context = (("" if role in ROLES else REMINDER) + f"\nwolfpack version: {version()}" + memory(root) + tooling(root, role)
                   + (flags_for(root, role) if role in ROLES else ""))
        if context:
            print(json.dumps({"hookSpecificOutput": {"hookEventName": "SubagentStart", "additionalContext": context.strip()}}))
    elif mode == "stop" and not data.get("stop_hook_active") and (not role or role in ROLES):
        # The pre-tool check sees Edit and Write only. This catches shell writes by a documents-only role.
        viol = state_dir(root) / "violations.json"
        if not role and viol.is_file():
            now = outside_docs(root)
            left = [f"{r}: {line}" for r, line in json.loads(viol.read_text()) if line in now]
            viol.unlink()
            if left:
                print("wolfpack: a role that writes documents only changed files outside docs/:\n" + "\n".join(left[:20])
                      + "\nUndo these changes, or tell the Brain why they stay.", file=sys.stderr)
                return 2
        if role in DOCS_ONLY and snap.is_file():
            new = sorted(outside_docs(root) - set(json.loads(snap.read_text())))
            if new:
                # A cloud thread does not hold a subagent on this exit code, so the main session checks again when it stops.
                held = json.loads(viol.read_text()) if viol.is_file() else []
                viol.write_text(json.dumps(held + [[role, line] for line in new]))
                print(f"wolfpack: files outside docs/ changed while the {role} worked:\n" + "\n".join(new[:20])
                      + "\nThis role writes documents only. Undo your changes to these files. "
                      "If another agent made them, say so in your report.", file=sys.stderr)
                return 2
        if before.is_file():
            same = json.loads(before.read_text()) == docs_state(root)
            before.unlink()
            if same:
                # shortcut: a document that another agent changed in the same minutes also counts; one run each would need a list per agent
                print(f"wolfpack: the {role} changed no document under docs/ in this run. Every piece of work leaves its document "
                      "(`team-charter`, rule 6). Write or update yours from its template. "
                      "If this run needed none, say why in your report.", file=sys.stderr)
                return 2
        result = subprocess.run([sys.executable, str(root / "docs" / "_tools" / "check_docs.py"), str(root)],
                                capture_output=True, text=True, timeout=50)
        errors = [l for l in result.stdout.splitlines() if l.startswith("ERROR")]
        if result.returncode == 1 and errors:
            print("wolfpack: the docs check fails. Fix these before you finish, or tell the Brain why you cannot:\n"
                  + "\n".join(errors[:20]), file=sys.stderr)
            return 2
        git_check = root / "docs" / "_tools" / "check_git.py"
        if git_check.is_file():
            result = subprocess.run([sys.executable, str(git_check), str(root)], capture_output=True, text=True, timeout=30)
            errors = [l for l in result.stdout.splitlines() if l.startswith("ERROR")]
            if result.returncode == 1 and errors:
                print("wolfpack: the branch name or a commit message breaks the git conventions (see the `git-conventions` skill). "
                      "Fix what is not pushed yet; for pushed history, tell the Brain:\n" + "\n".join(errors[:20]), file=sys.stderr)
                return 2
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # a broken hook must not block the session
        print(f"wolfpack hook skipped: {e}", file=sys.stderr)
        sys.exit(0)
