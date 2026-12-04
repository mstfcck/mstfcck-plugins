#!/usr/bin/env python3
"""Rebuild ../wcag-2.2-criteria.md from the WCAG 2.2 document: build_wcag.py <saved html of https://w3c.github.io/wcag/guidelines/22/>."""
import html
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "wcag-2.2-criteria.md"
PRINCIPLES = {"1": "Perceivable", "2": "Operable", "3": "Understandable", "4": "Robust"}


def main(source):
    page = Path(source).read_text(encoding="utf-8")
    rows = []
    for m in re.finditer(r'<section id="([^"]+)"[^>]*>\s*<div class="header-wrapper"><h4[^>]*>(<bdi class="secno">Success Criterion (?:(?!</h4>).)*)</h4>'
                         r'(?:(?!<section).)*?class="conformance-level">\(Level (A+)\)', page, re.S):
        title = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", m.group(2)))).strip()
        num, name = re.search(r"(\d\.\d\.\d+)\s+(.*)", title).groups()
        rows.append((num, name, m.group(3), m.group(1)))
    out = ["# WCAG 2.2 success criteria", "",
           "Source: Web Content Accessibility Guidelines (WCAG) 2.2, https://w3c.github.io/wcag/guidelines/22/ (read 2026-12-04). "
           "Copyright World Wide Web Consortium; W3C document use rules apply. This file lists each criterion's number, name and level only. "
           "The normative text is at the link; read it before you judge a criterion you are not sure about.", "",
           f"{len(rows)} criteria: " + ", ".join(f"{sum(r[2] == l for r in rows)} at level {l}" for l in ("A", "AA", "AAA")) + ". "
           "Conformance at a level needs every criterion of that level and of the levels below it."]
    principle = None
    for num, name, level, anchor in rows:
        if num[0] != principle:
            principle = num[0]
            out += ["", f"## {principle} {PRINCIPLES[principle]}", "| SC | Name | Level | Text |", "|---|---|---|---|"]
        out.append(f"| {num} | {name} | {level} | [text](https://www.w3.org/TR/WCAG22/#{anchor}) |")
    OUT.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(len(rows), "criteria")


if __name__ == "__main__":
    main(sys.argv[1])
