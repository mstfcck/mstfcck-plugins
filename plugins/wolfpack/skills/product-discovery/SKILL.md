---
name: product-discovery
description: How to evaluate a product idea and keep the living product brief - the discovery checklist (users, platforms, tenancy, languages, legal, accessibility, data, business, feasibility), the brief and roadmap templates, and when to re-evaluate. Use when a project starts, when a new idea or feature arrives, and whenever a change touches any brief dimension.
---
# Product discovery

Follow `team-charter` and `docs-system`. The goal is that the Brain never has to ask these questions themselves.

## Procedure
1. **Read the current state.** New project: the idea only. Existing app: the code, README and `docs/` first; derive what is already decided in practice.
2. **Walk the checklist** in [discovery-checklist.md](discovery-checklist.md). For every item record a status: `Decided` (by the Brain, link the decision), `Assumed` (your proposal, with the reason), `Unknown` (needs research or the Brain), `N/A` (with the reason).
3. **Research the unknowns** that facts can settle. Platform rules, store policies, laws and technical limits go to the domain-researcher. Competitors and user opinions go to the market-hunter. Never fill them from memory.
4. **Ask the Brain** only what facts cannot settle. The record of each question is a `proposed` decision document with your recommended answer and why. Batch them, at most five at a time. The brief's "Open questions" table links them. The lead thread sets a decision to `accepted` on the Brain's words.
5. **Challenge.** Name the weakest parts of the idea, the risks, and the cheaper version. Give a verdict: Go / Go with changes / Needs research / No-go.
6. **Write** `docs/product/brief.md` and `docs/product/roadmap.md`. Record each decision of the Brain as a decision document.

## Re-evaluate when
- a new idea or feature arrives (check its impact on every brief section);
- a change is proposed to one of: platforms, audience, markets, languages, tenancy, data, legal, accessibility (the charter's list);
- research is older than 6 months or a platform publishes new rules;
- a later stage reports that a brief assumption was wrong.

On re-evaluation, change the brief, add a line to its log, and list what existing features and designs the change breaks.

## Documents
Use the `brief`, `roadmap`, `feature` and `decision` templates from `docs-system`. Build the roadmap from the brief and from `docs/market/overview.md`: each phase states why now, with its evidence.
