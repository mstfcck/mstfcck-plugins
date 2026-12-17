#!/usr/bin/env python3
"""Run a long command and print only what a reader needs: the result, the lines that tell of a failure, and the end.

  python3 docs/_tools/run_quiet.py <command> [arguments...]
  python3 docs/_tools/run_quiet.py --selftest

A test run can print thousands of lines, and an agent pays for each one again on every later request.
The full output goes to a file; read parts of it with grep or sed when the short form is not enough.
The exit code is the command's own.
"""
import re
import subprocess
import sys
import tempfile

FAILURE = re.compile(r"\b(FAIL(ED|URE|URES)?|ERROR|Error|error:|Exception|Traceback|panic|AssertionError|Caused by)\b|✗|✘|×")
MOST, TAIL = 60, 25


def short(lines, code, log):
    """The short form: the exit code, up to MOST failure lines with their line numbers, the last TAIL lines, the log's path."""
    hits = [(i, l) for i, l in enumerate(lines, 1) if FAILURE.search(l)]
    out = [f"exit code {code}  ·  {len(lines)} lines  ·  full output: {log}"]
    if hits:
        out += [f"-- {len(hits)} line(s) that tell of a failure" + (f", the first {MOST}" if len(hits) > MOST else "") + " --"]
        out += [f"{i}: {l[:300]}" for i, l in hits[:MOST]]
    out += [f"-- the last {min(TAIL, len(lines))} line(s) --"] + [l[:300] for l in lines[-TAIL:]]
    return "\n".join(out) + "\n"


def run(command):
    with tempfile.NamedTemporaryFile("w", prefix="wolfpack-run-", suffix=".log", delete=False, encoding="utf-8") as log:
        code = subprocess.run(command, stdout=log, stderr=subprocess.STDOUT).returncode
    with open(log.name, encoding="utf-8", errors="replace") as f:
        print(short(f.read().splitlines(), code, log.name), end="")
    return code


def selftest():
    lines = [f"test {i} ok" for i in range(500)] + ["test 500 FAILED: expected 1, got 2"] + [f"test {i} ok" for i in range(501, 600)]
    text = short(lines, 1, "x.log")
    assert "exit code 1  ·  600 lines" in text and "501: test 500 FAILED" in text and len(text.splitlines()) == 3 + 1 + TAIL, text
    assert "that tell of a failure" not in short(["ok"], 0, "x.log")
    assert run([sys.executable, "-c", "import sys; print('boom Error'); sys.exit(3)"]) == 3
    print("selftest passed")
    return 0


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    sys.exit(selftest() if sys.argv[1] == "--selftest" else run(sys.argv[1:]))
