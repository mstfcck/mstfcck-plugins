#!/usr/bin/env python3
"""Rebuild ../asvs/*.md from the official ASVS CSV: build_asvs.py <csv> [version]."""
import csv
import re
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "asvs"


def main(source, version="5.0.0"):
    rows = list(csv.DictReader(open(source, encoding="utf-8-sig")))
    notice = (f"Source: OWASP Application Security Verification Standard {version}, "
              f"https://github.com/OWASP/ASVS/tree/v{version}, licensed CC BY-SA 4.0. Requirement text is unchanged.")
    for old in OUT.glob("V*.md"):
        old.unlink()
    chapters = {}
    for r in rows:
        chapters.setdefault((r["chapter_id"], r["chapter_name"]), []).append(r)
    for (cid, cname), reqs in chapters.items():
        slug = re.sub(r"[^a-z0-9]+", "-", cname.lower()).strip("-")
        out, section = [f"# {cid} {cname}", "", notice, "", "L is the lowest ASVS level that requires the row. Check a row when L is at or below the project's level."], None
        for r in reqs:
            if r["section_id"] != section:
                section = r["section_id"]
                out += ["", f"## {section} {r['section_name']}", "| ID | L | Requirement |", "|---|---|---|"]
            out.append(f"| {r['req_id']} | {r['L']} | {r['req_description'].replace('|', '/').strip()} |")
        (OUT / f"V{int(cid[1:]):02d}-{slug}.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"{len(rows)} requirements, {len(chapters)} chapters")


if __name__ == "__main__":
    main(*sys.argv[1:3])
