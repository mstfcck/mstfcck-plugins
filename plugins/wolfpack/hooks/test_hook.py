#!/usr/bin/env python3
"""Tests of wolfpack_hook.py: each case gives the hook the JSON an event would give it, in a project made for the test.

  python3 plugins/wolfpack/hooks/test_hook.py
"""
import importlib.util
import json
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
CHECKER = HERE.parent / "skills" / "docs-system" / "scripts" / "check_docs.py"
spec = importlib.util.spec_from_file_location("check_docs", CHECKER)
check_docs = importlib.util.module_from_spec(spec)
spec.loader.exec_module(check_docs)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp) / "app"
        root.mkdir()
        subprocess.run(["git", "init", "-q", "-b", "main", str(root)], check=True)

        def hook(mode, **data):
            run = subprocess.run([sys.executable, str(HERE / "wolfpack_hook.py"), mode], input=json.dumps({"cwd": str(root), **data}),
                                 capture_output=True, text=True)
            return run.returncode, run.stdout, run.stderr

        def context(out):
            return json.loads(out)["hookSpecificOutput"]["additionalContext"]

        def write(rel, role=None):
            return hook("pre-tool", tool_input={"file_path": str(root / rel)}, **({"agent_type": role, "agent_id": "w"} if role else {}))[0]

        # a repository without wolfpack: the hook names the adapter and blocks nothing
        out = hook("session-start")[1]
        assert "has no wolfpack docs system" in out and "load the `project-lead`" in out and "only the Brain's words start it" in out and hook("stop")[0] == 0
        check_docs.init(root)
        assert not check_docs.run(root, fix=True)[0]

        # the session start: the rules, and the next steps from the board
        code, out, _ = hook("session-start")
        assert code == 0 and "wolfpack is active" in out and "also loads `project-lead`" in out and "The board is empty" in out and "ADAPT" not in out, out
        feature = root / "docs/backlog/features/20261201/export.md"
        feature.parent.mkdir(parents=True)
        body = check_docs.PLACEHOLDER.sub("x", check_docs.parse((root / "docs/_templates/feature.md").read_text())[1])
        feature.write_text("---\ntype: feature\ntitle: Export\nstatus: idea\nowner: product-strategist\ncreated: 2026-12-01\nupdated: 2026-12-01\n"
                           "ui: no\nmerge: brain\nsecurity: none\nprivacy: none\nperformance: none\nsize: M\n---\n"
                           + body.replace("|---|---|---|---|---|\n", "|---|---|---|---|---|\n| 2026-12-01 | qa-engineer | developer | A row is lost | open |\n"))
        assert not check_docs.run(root, fix=True)[0], check_docs.run(root)[0]
        out = hook("session-start")[1]
        assert "- export (idea)" not in out, out  # an idea waits in the backlog: it is not a step
        feature.write_text(feature.read_text().replace("status: idea", "status: evaluating"))
        check_docs.run(root, fix=True)
        out = hook("session-start")[1]
        assert "- export (evaluating -> approved): product-strategist: 'Verdict: Go'" in out and "market-hunter: a current docs/market/overview.md" in out, out

        # an agent of the team starts: it gets the flags that are for it; when it reports, the lead gets the board again
        code, out, _ = hook("subagent-start", agent_type="wolfpack:developer", agent_id="a1")
        assert "Open flags for you:\n- Export (docs/backlog/features/20261201/export.md): for developer: A row is lost" in context(out), out
        assert "Open flags" not in context(hook("subagent-start", agent_type="wolfpack:architect", agent_id="a2")[1])
        done = hook("agent-done", tool_name="Agent", tool_input={"subagent_type": "wolfpack:developer"})[1]
        assert context(done).startswith("The board now") and "export (evaluating -> approved)" in context(done), done
        assert hook("agent-done", tool_name="Agent", tool_input={"subagent_type": "Explore"})[1] == ""

        # a role does not finish without a document, and the generated files are no document
        assert hook("stop", agent_type="wolfpack:developer", agent_id="a1")[0] == 2
        hook("subagent-start", agent_type="wolfpack:architect", agent_id="a3")
        (root / "docs/status.md").write_text("old\n")
        check_docs.run(root, fix=True)
        code, _, err = hook("stop", agent_type="wolfpack:architect", agent_id="a3")
        assert code == 2 and "changed no document under docs/" in err, err
        hook("subagent-start", agent_type="wolfpack:architect", agent_id="a4")
        feature.write_text(feature.read_text().replace("## Log\n", "## Log\n- 2026-12-01 architect: checked the size.\n"))
        assert hook("stop", agent_type="wolfpack:architect", agent_id="a4")[0] == 0
        assert hook("stop")[0] == 0

        # lanes: a role that writes documents stays in docs/; nobody changes what wolfpack installed; another plugin's agent is no role
        assert write("src/app.py", "wolfpack:docs-keeper") == 2 and write("docs/glossary.md", "wolfpack:docs-keeper") == 0
        assert write("src/app.py", "wolfpack:adapter") == 0 and write("src/app.py", "other:docs-keeper") == 0 and write("src/app.py") == 0
        for rel in ("docs/_tools/check_docs.py", "docs/_templates/issue.md"):
            assert write(rel) == 2 and write(rel, "wolfpack:adapter") == 2, rel

        # a shell write by a documents-only role is caught at its stop, and the lead thread is held too
        def work(agent, rel):
            (root / rel).parent.mkdir(exist_ok=True)
            (root / rel).write_text("x\n")
            feature.write_text(feature.read_text().replace("## Log\n", f"## Log\n- 2026-12-01 docs-keeper: run {agent}.\n"))
            return hook("stop", agent_type="wolfpack:docs-keeper", agent_id=agent)

        hook("stop", agent_type="wolfpack:architect", agent_id="a2")  # no role that writes code runs now
        hook("subagent-start", agent_type="wolfpack:docs-keeper", agent_id="k1")
        code, _, err = work("k1", "src/alone.py")
        assert code == 2 and "Undo your changes" in err and "src/alone.py" in err, err
        code, _, err = hook("stop")
        assert code == 2 and "docs-keeper: ?? src/alone.py" in err and "Undo these changes" in err, err
        # a role that writes code worked at the same time: the files can be its work, so nobody is blocked or told to undo
        hook("subagent-start", agent_type="wolfpack:docs-keeper", agent_id="k2")
        hook("subagent-start", agent_type="wolfpack:developer", agent_id="d1")
        assert work("k2", "src/beside.py")[0] == 0  # the developer still runs
        code, out, err = hook("stop")
        said = json.loads(out)["systemMessage"]
        assert code == 0 and "src/beside.py" in said and "parallel agent" in said and "src/alone.py" not in said and "ndo these" not in said + err, (out, err)
        hook("subagent-start", agent_type="wolfpack:docs-keeper", agent_id="k3")
        hook("stop", agent_type="wolfpack:developer", agent_id="d1")
        assert work("k3", "src/after.py")[0] == 0  # the developer stopped after this role started
        assert "src/after.py" in json.loads(hook("stop")[1])["systemMessage"]
        hook("subagent-start", agent_type="wolfpack:docs-keeper", agent_id="k4")
        assert work("k4", "src/late.py")[0] == 2 and hook("stop")[0] == 2  # no role that writes code since this one started
        assert hook("stop")[0] == 0

        # a checker that stops without an answer is not a pass
        (root / "docs/bad.md").write_bytes(b"\xff\xfe")
        code, _, err = hook("stop")
        assert code == 2 and "the docs check fails" in err, err
        (root / "docs/bad.md").unlink()
        assert hook("stop")[0] == 0

        # the project is not on this version: the Brain is told and asked. Nothing starts the adaptation on its own, and only the adapter is held
        template = root / "docs/_templates/issue.md"
        plain = template.read_text()
        template.write_text(plain + "\n## Extra\n")
        out = hook("session-start")[1]
        assert "ADAPT FIRST: 1 installed file(s) differ" in out and "--init" in out and str(root) in out, out
        assert "Only the Brain's words start the adaptation" in out, out
        code, out, err = hook("stop")
        assert code == 0 and err == "" and "The docs check did not run" in json.loads(out)["systemMessage"], (out, err)
        assert hook("stop", agent_type="wolfpack:developer", agent_id="b1") == (0, "", "")
        code, _, err = hook("stop", agent_type="wolfpack:adapter", agent_id="b2")
        assert code == 2 and "The adaptation is your work" in err, err
        template.write_text(plain)
        stamp = root / "docs/_tools/wolfpack.json"
        stamp.write_text('{"version": "0.20.1"}\n')
        assert "ADAPT FIRST: the project is on wolfpack 0.20.1" in hook("session-start")[1]
        stamp.unlink()
        assert "ADAPT FIRST: the project is on wolfpack before 0.29.0" in hook("session-start")[1]
        check_docs.init(root)
        assert "ADAPT" not in hook("session-start")[1] and hook("stop")[0] == 0

        # statistics: one row per session with its requests and context size, and one line for the Brain per 100k of context
        talk = Path(tmp) / "talk.jsonl"
        say = lambda i, read: json.dumps({"type": "assistant", "message": {"id": f"m{i}", "model": "x", "usage": {
            "input_tokens": 10, "cache_creation_input_tokens": 90, "cache_read_input_tokens": read, "output_tokens": 5}}})
        talk.write_text("\n".join([say(1, 50_000), say(1, 50_000), say(2, 120_000)]) + "\n")
        code, out, _ = hook("stop", transcript_path=str(talk), session_id="s1")
        row = json.loads((root / ".git/wolfpack/runs.jsonl").read_text().splitlines()[-1])
        assert code == 0 and (row["requests"], row["peak"], row["context"]) == (2, 120_100, 120_100), row
        assert "120k tokens after 2 requests" in json.loads(out)["systemMessage"], out
        assert hook("stop", transcript_path=str(talk), session_id="s1")[1] == ""
        assert "| lead | 1 | 2 | 120k |" in check_docs.stats_report(root)

        # what the project had before: the adaptation stays open until every archived file has its row
        (root / "docs/notes.md").write_text("# Notes\n")
        assert check_docs.init(root) == ["notes.md"]
        assert "ADAPTATION OPEN: docs/_archive holds 1 file(s)" in hook("session-start")[1]

    print("hook tests passed")


if __name__ == "__main__":
    main()
