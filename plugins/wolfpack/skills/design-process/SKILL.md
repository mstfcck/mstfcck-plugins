---
name: design-process
description: How the team designs before building - concept directions first, then foundations, then per-feature designs as Claude Design artifacts, each checked against the localization, accessibility, platform and states checklist. Use for any new product, new screen, UI change, design review, or when creating or updating a design artifact.
---
# Design process

Follow `team-charter`, `docs-system` and `accessibility-conformance`. Design is decided before development, for new projects and for every later UI change.

## Inputs (read first)
`docs/product/brief.md` (users, platforms, locales, accessibility target), platform guideline research in `docs/research/`, competitor profiles in `docs/market/`, and `docs/design/foundations.md` if it exists. If the brief is missing or unapproved, stop: design has nothing to stand on.

## Phase A - Concepts (new product or redesign)
1. Write 2 to 4 distinct concepts, one `design-concept` document each.
2. Each concept shows the same 2 or 3 key screens, as artboards side by side, so the Brain can compare.
3. Recommend one, with the reason. The uxui-designer writes each concept with status `proposed`. The Brain chooses: on the Brain's words the lead thread sets one to `chosen` and the others to `rejected`, and the choice is recorded as a decision document.

## Phase B - Foundations
First write `docs/accessibility/baseline.md` (`accessibility-conformance`): the team picks the WCAG 2.2 level and the added criteria, and asks the Brain only where that skill says. Then write `docs/design/foundations.md` for the chosen concept: tokens, components and states, navigation per platform, locales, accessibility target, and where the design system lives. The Brain approves the foundations. Everything later builds on this; no one-off styles.

## Phase C - Feature design (every UI change)
1. Write the `design-brief` document, status `draft`.
2. Produce or update the design from that brief (see "The design artifact"). The uxui-designer sets the brief to `in-design` while the artifact is in work.
3. The design-reviewer audits it against [design-checklist.md](design-checklist.md) and against the WCAG 2.2 criteria of the baseline, and writes a `design-review` document: a result per item (`pass`, `fail`, `not applicable`, `not verifiable`), and each fail as a row under "Findings" with severity `blocking` or `should fix`. After the UI is built, the same review runs again on the real UI.
4. Fix blocking findings and review again. When the latest design review is `approved`, the uxui-designer sets the brief to `in-review` and asks the Brain. On the Brain's words the lead thread sets it to `approved`, and only with the latest design review approved.

## The design artifact
- Designs and design systems are Claude Design artifacts. An artifact is a canvas of artboards.
- Record every artifact URL in the "Links" section of its design brief, and the design system's URL in the foundations. The URL is how other roles find the design.
- If your session can read and publish artifacts, create or update the artifact yourself from the design brief, and read it directly when you review or build.
- If it cannot, say so in your report. Then the Brain makes the change in Claude Design from the design brief, and the review uses an export.
- Lay out one artboard per screen, per state and per locale that matters, so problems are visible side by side.
- Never mark a design as reviewed or approved if you did not open the artifact or its export.

## Rules
- Real content in every supported language, never English-only mockups.
- Designing for a TV means designing focus states and remote navigation first.
- The checklist is run on every UI change, including "small" ones.
- A finding the designer disagrees with goes to the Brain; it is not ignored.
