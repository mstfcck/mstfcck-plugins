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
import time
from pathlib import Path

ROLES = {"product-strategist", "market-hunter", "domain-researcher", "uxui-designer", "design-reviewer",
         "architect", "developer", "code-reviewer", "security-reviewer", "privacy-reviewer", "qa-engineer", "docs-keeper", "adapter"}
# Roles that write documents only. The architect (spikes), developer and qa-engineer (tests) write code;
# the adapter moves the project's old files and corrects the links to them.
DOCS_ONLY = ROLES - {"architect", "developer", "qa-engineer", "adapter"}
# The band and the hook run the plugin's own checker, never the project's copy: one checker decides everywhere on this machine.
# The project's copy is for its CI. When it is not this version's, the first work is the adaptation, and the hook says so.
CHECKER = Path(__file__).resolve().parents[1] / "skills" / "docs-system" / "scripts" / "check_docs.py"
REMINDER = """wolfpack is active in this repository.
- Load the `team-charter` and `docs-system` skills before you work. Follow `feature-workflow`.
- The session that talks to the Brain also loads `project-lead` before its first answer.
- The user is the Brain. Evaluate and challenge an idea before design or code. Never fake feasibility.
- Every piece of work leaves its document from its template under docs/.
- Before you finish: python3 docs/_tools/check_docs.py --fix must report no errors.
- docs/status.md is the board. The list below is the same board, read now: work from it, do not work it out again.
- docs/memory.md holds the Brain's standing decisions. A row there wins over a wolfpack default.
- Branches follow Conventional Branch (feature/..., fix/..., chore/...), commits follow Conventional Commits (feat: ..., fix: ...).
- When wolfpack itself blocks, delays or misleads you, or the Brain corrects the team: write a feedback entry (`self-assessment`)."""
CONTEXT_STEP = 100_000  # tokens of lead context between two lines to the Brain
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


def read_board(root):
    """The board as the plugin's checker prints it now, or None when it gives no answer."""
    try:
        run = subprocess.run([sys.executable, str(CHECKER), "--board", str(root)], capture_output=True, text=True, timeout=12)
        return json.loads(run.stdout) if run.returncode == 0 else None
    except Exception:
        return None


def behind(b):
    """Why the project is not on this wolfpack, or "" when its checker and templates are this version's, byte for byte."""
    w = (b or {}).get("wolfpack") or {}
    if w.get("project") != w.get("plugin"):
        return f"the project is on wolfpack {w.get('project') or 'before 0.29.0'}, the plugin is {w.get('plugin')}"
    if w.get("differs"):
        return f"{len(w['differs'])} installed file(s) differ from wolfpack {w.get('plugin')}, first: {w['differs'][0]}"
    return ""


def adapt_first(root, b):
    why = behind(b)
    if why:
        return (f"\n\nADAPT FIRST: {why}. Tell the Brain this before any other work, and ask. Only the Brain's words start the "
                f"adaptation: never start the `adapter` agent on your own. When the Brain says so, start it (`project-adaptation`): it runs "
                f"`python3 \"{CHECKER}\" --init --ci \"{root}\"` and brings every document to this version's form. "
                "Until then the docs check of this version cannot judge the project, and the hook does not run it.")
    state = (b or {}).get("adaptation") or {}
    if state.get("archived") and state.get("status") != "done":
        return (f"\n\nADAPTATION OPEN: docs/_archive holds {state['archived']} file(s) of the project's earlier form, and docs/adaptation.md "
                "is not `done`. Start the `adapter` agent to go on with it. New work does not wait for it.")
    return ""


def tooling(b, role):
    """Tool rows that are not ready, so the gap is seen when the work starts, not after it."""
    rows = [f"- row {t['row']}, {t['state']}: {t['need']} on {t['platform']} (owner: {t['owner']})"
            for t in (b or {}).get("tools", []) if role not in ROLES or t["owner"] == role]
    if not rows:
        return ""
    return ("\n\nTools not ready (docs/tooling.md):\n" + "\n".join(rows[:15])
            + "\nWhen the work needs one of these checks, do not only note it. Follow `toolchain`: the owner chooses the tool, "
              "a developer task sets it up in the same piece of work, and the Brain is told. "
              "A role that cannot set it up ends its report with a `Tool actions` list, and the lead thread then starts "
              "the set-up task itself without asking the Brain (an issue of kind chore). "
              "A narrow request is not a reason to leave the gap open.")


def flags_for(b, role):
    """Open flags for this role, so a flag reaches its owner when the owner starts, not when someone remembers it."""
    rows = [f"- {x['title']} (docs/{x['path']}): {x['what']}" for x in (b or {}).get("flags", []) if x.get("role") == role]
    if not rows:
        return ""
    return ("\n\nOpen flags for you:\n" + "\n".join(rows[:15])
            + "\nDo the ones that belong to your task and set their row to `done`. Name the others in your report.")


def next_steps(b):
    """What the lead thread does next, worked out by the checker from the documents. The lead does not derive it again:
    it starts the named role for each step. This is how the hook steers the lead thread without a model."""
    if not b:
        return "\n\nThe docs checker gave no board. Run `python3 docs/_tools/check_docs.py` and read its output."
    out = []
    if b["waiting"]:
        out.append(f"Waits for the Brain ({len(b['waiting'])}), tell the Brain first:")
        out += [f"- {x['what']}: {x['title']} (docs/{x['path']})" for x in b["waiting"][:6]]
    if b["blockers"]:
        out.append(f"Blockers ({len(b['blockers'])}):")
        out += [f"- {x['what']}: {x['title']} (docs/{x['path']})" for x in b["blockers"][:6]]
    steps = []
    for f in b["features"]:
        if f["status"] == "ready":
            steps.append(f"- {f['name']} (ready): " + ("the Brain merges it." if f["merge"] == "brain" else "merge it (`merge: auto`).")
                         + " When its pull request is merged, set `shipped`.")
        elif f["missing"]:
            steps.append(f"- {f['name']} ({f['status']} -> {f['next']}): " + "; ".join(f"{n['role']}: {n['what']}" for n in f["missing"][:4])
                         + (f"; and {len(f['missing']) - 4} more (docs/status.md)" if len(f["missing"]) > 4 else ""))
        elif f["next"] and f["status"] != "idea":  # an idea waits in the backlog: it is not a step
            steps.append(f"- {f['name']} ({f['status']}): nothing is missing for `{f['next']}`. Set that status when its work starts"
                         + (", after the Brain approved it." if f["next"] == "approved" else "."))
    steps += [f"- issue {x['name']} ({x['what']}, {x['status']}): developer, then code-reviewer; qa-engineer when behaviour changes" for x in b.get("work", [])[:6]]
    if steps:
        out.append("Next step for each piece of work (role: what it must supply):")
        out += steps[:12]
    if b["errors"]:
        out.append(f"The docs check has {b['errors']} error(s): run `python3 docs/_tools/check_docs.py` and fix them, or start the docs-keeper.")
    if not out:
        return "\n\nThe board is empty: nothing waits, nothing blocks, no feature is in work."
    return ("\n\nThe board now (the checker read it from the documents):\n" + "\n".join(out)
            + "\nStart the named role for each step, in the background where you can. A step for `brain` is a question for the Brain. "
              "Write one bullet when an agent starts and when it reports.")


def docs_state(root):
    """Each document with its time and size, to see at the stop whether the agent left a document.
    The generated files do not count: `--fix` alone must not pass for a document."""
    docs = root / "docs"
    return {f.relative_to(root).as_posix(): [f.stat().st_mtime_ns, f.stat().st_size] for f in docs.rglob("*.md")
            if f.name != "index.md" and f != docs / "status.md" and not f.relative_to(docs).parts[0].startswith("_")}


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


def beside_code(root, snap):
    """True when a role that writes code worked while this documents-only role did: one runs now (its `running-` file,
    not older than a day), or one stopped after this role started. Then a changed file outside docs/ can be its work."""
    d = state_dir(root)
    stopped = d / "code-stopped"
    return (any(time.time() - f.stat().st_mtime < 86400 for f in d.glob("running-*"))
            or (stopped.is_file() and stopped.stat().st_mtime_ns >= snap.stat().st_mtime_ns))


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
    # Each request reads the whole context again: the number of requests and the context size explain the cached total.
    sizes = [sum(int(u.get(keys[k]) or 0) for k in ("in", "cache_write", "cache_read")) for _, u, _ in seen.values()]
    row.update(requests=len(sizes), peak=max(sizes), context=sizes[-1])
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
        return None
    row = spent(path)
    if not row:
        return None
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
    return row


def large_context(root, data, row):
    """A line for the Brain when the lead thread's context passes the next 100k tokens. No model reads it, so it costs no tokens."""
    step = row["context"] // CONTEXT_STEP
    f = state_dir(root) / f"context-{data.get('session_id') or ''}.txt"
    if step < 1 or (f.is_file() and int(f.read_text() or 0) >= step):
        return ""
    f.write_text(str(step))
    return (f"wolfpack: the context of this thread is {row['context'] // 1000}k tokens after {row['requests']} requests, and each request "
            "reads all of it again. The documents hold the state: start a new thread for the next piece of work.")


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    data = json.load(sys.stdin)
    tool_input = data.get("tool_input") or {}
    target = tool_input.get("file_path") or tool_input.get("notebook_path") or ""
    path = Path(target) if Path(target).is_absolute() else Path(data.get("cwd") or ".") / target
    # For a write, the file decides which repository applies, not the shell's directory.
    root = find_root(path.parent if target else data.get("cwd") or ".")
    if not root:
        cwd = Path(data.get("cwd") or ".")
        if mode == "session-start" and any((d / ".git").exists() for d in [cwd, *cwd.glob("*")][:50]):
            print(f"wolfpack {version()}: this repository has no wolfpack docs system. If you talk to the Brain, load the `project-lead` "
                  "skill before your first answer. To work here with the team's rules, the `adapter` agent runs first "
                  "(`project-adaptation`): it installs the docs system, moves the documents the project has to docs/_archive and brings "
                  "the project to this version's form. Tell the Brain and ask: only the Brain's words start it.")
        return 0
    # Only this plugin's agents are roles: another plugin's `developer` is not held to wolfpack's lanes.
    kind = data.get("agent_type") or ""
    role = kind.split(":")[-1] if kind.startswith("wolfpack:") or ":" not in kind else ""
    snap = state_dir(root) / f"agent-{data.get('agent_id')}.json"
    before = state_dir(root) / f"docs-{data.get('agent_id')}.json"
    note = ""
    if role in ROLES - DOCS_ONLY and data.get("agent_id") and mode in ("subagent-start", "stop"):
        # Which roles that write code work now, so a documents-only role is not blamed for their files (`beside_code`).
        running = state_dir(root) / f"running-{data['agent_id']}"
        if mode == "stop":
            running.unlink(missing_ok=True)
            (state_dir(root) / "code-stopped").write_text("")
        else:
            running.write_text(role)
    if mode == "stop":
        try:
            row = record(root, data, role)
            note = large_context(root, data, row) if row and not data.get("agent_id") else ""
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
    elif mode == "stop" and said.getvalue():
        note = "\n".join(filter(None, [said.getvalue().strip(), note]))  # a notice that does not block is for the Brain
    elif said.getvalue():
        print(said.getvalue(), end="", file=sys.stderr)
    if note and code == 0:
        print(json.dumps({"systemMessage": note}))
    log(root, f"{mode} event={data.get('hook_event_name')} role={role or '-'} agent_id={data.get('agent_id') or '-'} "
              f"cwd={data.get('cwd')} snapshot={'yes' if snap.is_file() else 'no'} exit={code}")
    return code


def act(mode, data, root, role, path, target, snap, before):
    installed = [root / "docs" / "_tools", root / "docs" / "_templates"]
    if mode == "session-start":
        b = read_board(root)
        print(REMINDER + f"\n- wolfpack version: {version()}" + adapt_first(root, b) + next_steps(b) + memory(root) + tooling(b, role))
    elif mode == "agent-done":
        # An agent of the team reported. The lead gets the board as it is now, so the next step comes from the documents, not from memory.
        if (tool_input := data.get("tool_input") or {}).get("subagent_type", "").split(":")[-1] in ROLES:
            b = read_board(root)
            print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": (adapt_first(root, b) + next_steps(b)).strip()}}))
    elif mode == "pre-tool" and target and any(d in [path.resolve(), *path.resolve().parents] for d in (x.resolve() for x in installed)):
        print(f"wolfpack: {target} is installed by wolfpack and is the same in every project: no session changes it. "
              f"To update it, run `python3 \"{CHECKER}\" --init \"{root}\"`. A template that does not fit is a feedback entry (`self-assessment`).",
              file=sys.stderr)
        return 2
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
        b = read_board(root)
        context = (("" if role in ROLES else REMINDER) + f"\nwolfpack version: {version()}" + (adapt_first(root, b) if role == "adapter" else "")
                   + memory(root) + tooling(b, role) + (flags_for(b, role) if role in ROLES else ""))
        if context:
            print(json.dumps({"hookSpecificOutput": {"hookEventName": "SubagentStart", "additionalContext": context.strip()}}))
    elif mode == "stop" and not data.get("stop_hook_active") and (not role or role in ROLES):
        # The pre-tool check sees Edit and Write only. This catches shell writes by a documents-only role.
        viol = state_dir(root) / "violations.json"
        if not role and viol.is_file():
            now = outside_docs(root)
            held = [(r, line, bool(more and more[0])) for r, line, *more in json.loads(viol.read_text()) if line in now]
            viol.unlink()
            left, shared = ([f"{r}: {line}" for r, line, beside in held if beside is want] for want in (False, True))
            if shared:
                print("wolfpack: files outside docs/ changed while a role that writes documents only worked, and a role that writes code "
                      "worked at the same time:\n" + "\n".join(shared[:20]) + "\nThey can be the work of the parallel agent, so nothing is blocked "
                      "and nothing is to undo. Look at them only if no agent was asked to change these files.", file=sys.stderr)
            if left:
                print("wolfpack: a role that writes documents only changed files outside docs/:\n" + "\n".join(left[:20])
                      + "\nUndo these changes, or tell the Brain why they stay.", file=sys.stderr)
                return 2
        if role in DOCS_ONLY and snap.is_file():
            new = sorted(outside_docs(root) - set(json.loads(snap.read_text())))
            if new:
                # A cloud thread does not hold a subagent on this exit code, so the lead thread checks again when it stops.
                held, beside = json.loads(viol.read_text()) if viol.is_file() else [], beside_code(root, snap)
                viol.write_text(json.dumps(held + [[role, line, beside] for line in new]))
                if beside:  # not this role's files for certain: the lead thread tells the Brain, and nobody is told to undo
                    new = []
            if new:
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
        why = behind(read_board(root)) if (root / "docs" / "_templates").is_dir() else ""
        if why and role == "adapter":
            print(f"wolfpack: {why}. The adaptation is your work: run step 1 of `project-adaptation`, or say in your report why you cannot.", file=sys.stderr)
            return 2
        if why:
            # The adaptation starts on the Brain's words only: a block here made the session start it without an answer.
            if not role:
                print(f"wolfpack: {why}. The docs check did not run: this version cannot judge the project until it is adapted. "
                      "To adapt it, say: start the adapter agent.", file=sys.stderr)
            return 0
        for name, lead_in in (("check_docs.py", "the docs check fails. Fix these before you finish, or tell the Brain why you cannot"),
                              ("check_git.py", "the branch name or a commit message breaks the git conventions (see the `git-conventions` skill). "
                                               "Fix what is not pushed yet; for pushed history, tell the Brain")):
            try:
                result = subprocess.run([sys.executable, str(CHECKER.with_name(name)), str(root)], capture_output=True, text=True, timeout=25)
            except subprocess.TimeoutExpired:
                print(f"wolfpack: {name} gave no answer in 25 seconds, so nothing was checked. Run it yourself and read its output.", file=sys.stderr)
                return 2
            if result.returncode:
                # A check that stops with no ERROR line has crashed: that is not a pass.
                errors = [l for l in result.stdout.splitlines() if l.startswith("ERROR")] or (result.stderr or result.stdout).strip().splitlines()[-6:]
                print(f"wolfpack: {lead_in}:\n" + "\n".join(errors[:20]), file=sys.stderr)
                return 2
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # a broken hook must not block the session
        print(f"wolfpack hook skipped: {e}", file=sys.stderr)
        sys.exit(0)
