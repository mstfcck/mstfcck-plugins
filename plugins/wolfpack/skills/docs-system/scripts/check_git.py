#!/usr/bin/env python3
"""Check the branch name (Conventional Branch 1.1.0) and the commit messages (Conventional Commits 1.0.0).

  check_git.py [ROOT]     check the current branch and its commits that are not on the base branch
  check_git.py --selftest

In a pull-request workflow the branch comes from GITHUB_HEAD_REF and the base from GITHUB_BASE_REF.
docs/_tools/git-conventions.txt may hold "branch: off" or "commit: off" for a project that keeps its own standard.
"""
import os
import re
import subprocess
import sys
from pathlib import Path

# The pattern published by the specification, https://conventionalbranch.org/v1.1.0/spec.json
BRANCH = re.compile(r"^(?:main|master|develop|(?:feature|feat|bugfix|fix|hotfix|release|chore|ai|copilot|cursor|claude|codex)/"
                    r"[a-z0-9]+(?:\.[a-z0-9]+)*(?:-[a-z0-9]+(?:\.[a-z0-9]+)*)*)$")
TRUNKS = ("main", "master", "develop")
TYPES = "feat|fix|docs|test|refactor|perf|build|ci|style|chore|revert"
COMMIT = re.compile(rf"^(?:{TYPES})(?:\([^()\s][^()]*\))?!?: \S", re.I)
SKIP = re.compile(r'^(?:Merge |Revert "|fixup! |squash! |amend! )')


def git(root, *args):
    r = subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True, timeout=20)
    return r.stdout.strip() if r.returncode == 0 else ""


def bad_message(message):
    """Return the problem with one commit message, or None."""
    lines = message.split("\n")
    if SKIP.match(lines[0]):
        return None
    if not COMMIT.match(lines[0]):
        return f"'{lines[0][:70]}' is not '<type>[(scope)][!]: <description>' with a type from {TYPES.replace('|', ', ')}"
    if len(lines) > 1 and lines[1].strip():
        return f"'{lines[0][:70]}': the body must start one blank line after the description"
    return None


def check(root):
    off = root / "docs" / "_tools" / "git-conventions.txt"
    off = {l.replace(" ", "").lower() for l in off.read_text(encoding="utf-8").splitlines()} if off.is_file() else set()
    branch = os.environ.get("GITHUB_HEAD_REF") or git(root, "symbolic-ref", "--short", "-q", "HEAD")
    errors = []
    if not branch:  # detached HEAD, or not a git repository
        return errors
    if "branch:off" not in off and not BRANCH.match(branch):
        errors.append(f"branch '{branch}' does not follow Conventional Branch: <type>/<description>, type one of feature, feat, bugfix, fix, "
                      "hotfix, release, chore (or ai, claude, codex, copilot, cursor); description in lowercase letters, digits, hyphens and dots")
    if "commit:off" in off or branch in TRUNKS:
        return errors
    base = os.environ.get("GITHUB_BASE_REF")
    bases = [f"origin/{base}"] if base else ["origin/HEAD", *(f"origin/{t}" for t in TRUNKS), *TRUNKS]
    base = next((b for b in bases if git(root, "rev-parse", "--verify", "-q", b)), None)
    if not base:
        return errors
    for entry in git(root, "log", "--no-merges", "--format=%h%x00%B%x01", f"{base}..HEAD").split("\x01"):
        sha, _, message = entry.strip().partition("\x00")
        problem = sha and bad_message(message.strip())
        if problem:
            errors.append(f"commit {sha}: {problem}")
    return errors


def selftest():
    for ok in ("main", "feature/add-login-page", "feat/issue-123-new-login", "fix/header-bug", "release/v1.2.0",
               "chore/upgrade-node-v20.11", "claude/security-patch"):
        assert BRANCH.match(ok), ok
    for bad in ("Feature/Add-Login", "feature/new--login", "feature/-new-login", "feature/new-login-", "release/v1.-2.0",
                "fix/header bug", "fix/header_bug", "unknown/some-task", "feat/123/abc", "docs/readme"):
        assert not BRANCH.match(bad), bad
    for ok in ("feat: allow provided config object to extend other configs", "feat(api)!: send an email", "docs: correct spelling of CHANGELOG",
               "fix: prevent racing of requests\n\nIntroduce a request id.\n\nRefs: #123", "Merge branch 'main' into feature/x",
               'Revert "feat: add login"', "FIX: casing is not significant"):
        assert bad_message(ok) is None, ok
    for bad in ("Add login page", "feat:no space", "feat : space before colon", "feet: wrong type", "feat():  empty scope",
                "wolfpack 0.12.0: a version is not a type", "fix: no blank line\nbody starts here"):
        assert bad_message(bad), bad
    print("selftest passed")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if "--selftest" in sys.argv:
        sys.exit(selftest())
    found = check(Path(args[0] if args else ".").resolve())
    for e in found:
        print("ERROR " + e)
    print(f"{len(found)} error(s)" if found else "git OK")
    sys.exit(1 if found else 0)
