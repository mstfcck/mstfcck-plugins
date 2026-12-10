# Design checklist

Run on every design and every UI change. Result per item: `pass`, `fail`, `not applicable` or `not verifiable`. Each `fail` is a row under "Findings" in the design review, with severity `blocking` or `should fix`. Thresholds below are WCAG 2.2 AA and common platform values; confirm the current platform numbers in `docs/research/` before relying on them.

## A. Localization
- [ ] Every screen is shown in every supported locale, with real translated strings.
- [ ] Longest-text case shown (expect 30 to 40 percent growth from English; long single words in German, Finnish, Turkish).
- [ ] Diacritics are not clipped and do not collide with neighbours: check marks above capitals (İ Ö Ü Ğ Â Î Û), marks below (Ç Ş ç ş) and descenders (g ğ y p) in headings, buttons, chips, tabs, badges and table rows.
- [ ] Line height and container height are not fixed to the English x-height; no fixed-height box clips text.
- [ ] Case transforms are locale-aware: Turkish i → İ and ı → I. No forced uppercase without knowing the language.
- [ ] The font covers every glyph of every supported locale at every weight used; no fallback-font mixing inside a word.
- [ ] Truncation is defined per element (wrap, ellipsis, scale) and never hides meaning.
- [ ] No text baked into images or icons.
- [ ] Right-to-left layout mirrored, if any RTL locale is supported.
- [ ] Dates, numbers, currency, plurals and sort order follow the locale.

## B. Accessibility
These items are the common failures, for a quick self-check. The full list is the WCAG 2.2 criteria of `docs/accessibility/baseline.md`; the review records it criterion by criterion (`accessibility-conformance`).
- [ ] Contrast: text at least 4.5:1, large text and UI components / focus indicators at least 3:1, in every theme.
- [ ] Meaning never depends on color alone.
- [ ] Target size: at least 24 by 24 CSS px (WCAG 2.2), and the platform minimum (commonly 44 by 44 pt on iOS, 48 by 48 dp on Android).
- [ ] Visible focus on every interactive element; logical focus order; focus is never trapped or hidden.
- [ ] Everything works with keyboard, remote / D-pad or switch control alone; no gesture-only action.
- [ ] Every control has an accessible name, role and state; images have text alternatives; headings and landmarks are structured.
- [ ] Text scales to 200 percent / the platform's largest text setting without loss or overlap.
- [ ] Motion can be reduced; nothing flashes more than three times per second.
- [ ] Media: captions / subtitles, and controls reachable by every input method.
- [ ] Errors are described in text, next to their cause, with a way to fix them.
- [ ] Time limits can be extended or turned off.
- [ ] Sign-in does not depend on a memory or puzzle test alone.

## C. Platform
- [ ] Follows the current design guidelines of each target platform (dated research linked).
- [ ] Safe areas, notches, system bars and gestures respected; TV overscan margins respected.
- [ ] TV: readable at viewing distance, focus state obvious, every screen reachable with the remote, back behaves as the platform expects.
- [ ] Light and dark themes, if the platform or brief expects them.
- [ ] Every target screen size and orientation in the brief is shown.

## D. States and content
- [ ] Empty, loading, error, offline, partial data, permission denied, first run.
- [ ] Zero, one, many, very many items; very long and very short content.
- [ ] Destructive actions are confirmed or undoable.

## E. Consistency
- [ ] Only tokens and components from `docs/design/foundations.md`; any new one is added there first.
- [ ] Same thing looks and behaves the same everywhere.

## F. Words
- [ ] Every term matches `docs/glossary.md`, in every locale.
- [ ] Labels say what happens ("Delete playlist"), not "OK" or "Yes".
- [ ] Permission and consent prompts appear when the feature needs them, and say why.

## G. Audience fit
- [ ] Matches the target users in the brief (age group, expertise, context of use).
- [ ] If children can use it: age-appropriate content and language, no dark patterns, parental gates where the platform requires them.
