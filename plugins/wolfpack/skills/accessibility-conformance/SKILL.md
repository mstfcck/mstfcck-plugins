---
name: accessibility-conformance
description: How the team makes a product accessible - WCAG 2.2 as the fixed criteria list, how the team itself picks the conformance level and the extra criteria that the product's users need, the accessibility baseline, how every design and every UI change is checked criterion by criterion, and when to ask the Brain. Use when writing or changing the accessibility baseline, before designing or building any screen, and before any accessibility check of a design or of implemented UI.
---
# Accessibility conformance

Follow `team-charter`, `docs-system` and `design-process`. The criteria list is WCAG 2.2: 86 success criteria in `${CLAUDE_SKILL_DIR}/wcag-2.2-criteria.md`, with a link to the normative text of each. Every accessibility check starts from that table, not from memory.

Accessibility is not a stage. It is decided once, in the baseline; it shapes every design; and it is verified on every UI change, in the design and again in the built UI.

## The level: the team decides
The team picks the level and records it. It does not wait for the Brain, and it asks only where something is unclear (see "Ask the Brain").

1. **The minimum is WCAG 2.2 level AA**: every level A and level AA criterion (55 of the 86). Never go below it on your own.
2. **Add level AAA criteria one by one** where the brief's users need them. Level AAA as a whole is not a sensible target for most products; single criteria are. Examples of the reasoning: older users or low vision, look at 1.4.6 Contrast (Enhanced) and 1.4.8 Visual Presentation; users with cognitive or learning disabilities, look at 3.1.5 Reading Level and 3.3.9 Accessible Authentication (Enhanced); users who cannot use a pointer well, look at 2.5.5 Target Size (Enhanced). Give the reason for each one you add.
3. **Mark what does not apply**, with a reason a stranger can check: no audio or video means the 1.2 criteria do not apply.
4. **Platforms.** WCAG is written for web content. For a native app, a TV app or a desktop app, apply each criterion through the platform's own accessibility support (screen reader, text size setting, focus and remote navigation, switch control), and add the platform's own accessibility guideline as research (domain-researcher). Where a criterion has no meaning on a platform, say so in the baseline.
5. **Law.** Some markets require a named standard for some products. That is research, not memory: ask the domain-researcher for the brief's markets, and raise the level if the research says so.

## Ask the Brain
Put a `proposed` decision to the Brain, with your recommendation, only when:
- a criterion conflicts with a product, brand or design decision the Brain made (brand colors that fail contrast, a gesture-only interaction, an autoplaying video);
- meeting a criterion costs much more than the feature it belongs to, and you would rather drop or change the feature;
- someone wants an exception: any AA criterion not met, on any screen. Only the Brain accepts that, and it becomes an override in `docs/memory.md`;
- the brief does not say who the users are, so you cannot tell which AAA criteria they need;
- the research says a law may apply and the level it asks for is unclear.
Everything else you decide, record, and report.

## The baseline (once per project, then kept current)
The uxui-designer writes `docs/accessibility/baseline.md` from the `accessibility-baseline` template, before the design foundations are approved: the level, the added criteria, the criteria that do not apply, how each platform is covered, what the team tests with, and the tools. The level is the frontmatter key `wcag`: `AA` or `AAA`. `AA` with single criteria under "Added criteria" is the normal value; `AAA` means every criterion of level AAA. When no question for the Brain is open, the uxui-designer sets the baseline to `approved` and tells the Brain the level and the reasons in the report. The Brain does not approve it. Re-check it when the brief changes users, platforms or markets.

## In every design
The designer designs to the baseline from the first artboard; a review at the end is too late for contrast, target size, focus order and text scaling. The design brief's "Accessibility requirements" names the criteria this screen makes hard, and how the design meets them.

## Check a design or a UI change
The design-reviewer does this on every UI change, on the design and again on the implemented UI.
1. Read the baseline. The criteria to check are: every A and AA criterion, plus the added ones, minus the ones the baseline marks as not applicable.
2. For each criterion the change can affect, record one row: the number, the result, the evidence.
   - `pass`: you measured or saw it. Give the value (contrast ratio from the real color values, target size from the tokens or the code, the accessible name in the code) and where.
   - `fail`: it becomes a finding.
   - `not applicable`: this change does not touch what the criterion is about.
   - `not verifiable`: it needs a screen reader, a device, a text-size setting or a running build you do not have. List the exact step for the Brain.
3. On implemented UI, the design-reviewer runs the automated accessibility check from `docs/tooling.md` and records the command and the result. The qa-engineer does the keyboard-only or remote-only pass of each flow and reports its failures to the design-reviewer. If that row is missing or a `gap`, choose the tool for this platform yourself and have it set up, as `toolchain` says; do not wait for the Brain to name one. An automated tool finds only part of the failures; a clean run is not a pass for the criteria it cannot test.
4. Write the rows into the "Accessibility (WCAG 2.2)" section of the design review.

## Rules
- **The table first.** Never report "accessible" without the criterion rows behind it.
- **Measure, do not judge by eye.** A contrast ratio is a number. A target size is a number.
- **A failed criterion is a finding by itself.** Cite its number, the screen, and who cannot do what: "a keyboard user cannot reach the Save button".
- **Never lower the level or mark a criterion as not applicable to pass a review.**
- **Not verifiable is not pass.** A screen-reader check that nobody ran is listed for the Brain.
