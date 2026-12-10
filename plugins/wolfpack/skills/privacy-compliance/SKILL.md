---
name: privacy-compliance
description: How the team handles privacy and data-protection law - the markets a product is offered in decide which laws apply (GDPR, KVKK, CCPA, LGPD and others), a data inventory records what personal data is held and why, a core checklist built on the GDPR principles is checked for every feature that touches personal data, and the differences per law are researched from official sources. Use when writing or changing the privacy baseline, when a market is added, when deciding whether a feature needs a privacy review, when designing anything that collects, uses, shares or deletes personal data, and before any privacy check.
---
# Privacy compliance

Follow `team-charter` and `docs-system`. Privacy is not security. Security asks "can someone get in"; `security-verification` covers that, including the technical protection of data (ASVS V14). Privacy asks "are we allowed to hold and use this data, and can the person control it". The answer depends on where the product is offered.

**This is not legal advice.** The team researches, checks the code against the research, and says where a lawyer must look. Charter rule 11 applies to every document made here.

## How it is built
1. **Markets decide the laws.** The brief lists the countries and regions where the product is offered ("Markets"). A market is where the users are, not where the server is.
2. **The laws are researched, never remembered.** For each market the domain-researcher finds the laws that apply and their current text, from the official source (the law itself, the regulator), with the URL and the date. The usual research rules hold: older than six months is re-checked.
3. **One core, then the differences.** The core checklist (`${CLAUDE_SKILL_DIR}/core-checklist.md`) is built on the GDPR principles. Many laws follow the same shape, so the core covers most of them. What a law asks beyond or differently from the core goes into the baseline's "Differences per law" table, one row per requirement.
4. **The data inventory is the map.** Every piece of personal data the product holds has a row: purpose, legal basis, retention, where it is stored, who else receives it. A review checks a change against that map.

## Laws to look for
A starting list, not a complete one and not a statement of what applies. The domain-researcher confirms each for the product's markets and looks for others.

| Market or case | Look for |
|---|---|
| EU and EEA | GDPR; the ePrivacy rules for cookies, trackers and marketing messages; the EU AI Act when the product uses AI on people |
| United Kingdom | UK GDPR, Data Protection Act 2018, PECR |
| Türkiye | KVKK (Law No. 6698) and the authority's decisions |
| United States | state laws (California CCPA/CPRA and others); COPPA for children; HIPAA for health data held for care providers |
| Brazil | LGPD |
| Canada | PIPEDA and provincial laws |
| Any app store | Apple's privacy labels and tracking permission; Google Play's Data safety form |
| Any market | rules for children, health data, payments, marketing messages, and data that must stay in the country |

## The baseline (once per project, then kept current)
The privacy-reviewer writes `docs/privacy/baseline.md` from the `privacy-baseline` template:
1. Take the markets from the brief. If the brief has none, stop: that is a question for the Brain.
2. Ask for research on the laws of each market (one research document per law or market).
3. Build the data inventory from the code: models, tables, forms, logs, analytics events, third-party SDKs and API calls. The code is the truth about what is collected today.
4. Fill "User rights" with where in the product a user does each one. "Nowhere" is an answer, and a finding.
5. Fill "Differences per law" from the research.
6. Fill "For professional review": what a lawyer must confirm. The Brain decides when to get that review, and records it.
The Brain approves the baseline. **Re-check it** when the brief's markets change, when a law in "Laws that apply" changes, and every six months; the docs check warns when an approved baseline is older than that. A new market is the Brain's decision: the baseline is re-checked for that market before anything ships there.

## When a feature needs a review
A feature has `privacy: required` when it does any of these: collects personal data that is not in the inventory; uses data in the inventory for a new purpose; sends personal data to a new third party (SDK, API, AI provider, analytics, email service); changes retention, deletion, export or consent; adds tracking, profiling or an automated decision about a person; touches data of children or a special category (health, biometrics, religion, and so on); or is the first feature for a new market. Otherwise `privacy: none`, with the reason in the Evaluation. Personal data is anything about an identifiable person: an e-mail address, a device ID and an IP address count. When in doubt, required. A change that touches this list is a feature, not a small change from an issue.

## Review a feature
1. Read the baseline, the feature document, the technical design ("Privacy"), then the diff and the code it connects to.
2. List the personal data this change touches: each field, where it comes from, where it goes.
3. Check every row of the core checklist. Record the ID, the result and the evidence:
   - `pass`: you saw the code, the document or the screen. Give file and line.
   - `fail`: it becomes a finding.
   - `not applicable`: the change does not touch what the row is about.
   - `not verifiable`: a contract, a store form, a running flow or a legal judgement that you cannot see. List the exact step for the Brain.
4. Check every row of "Differences per law" that the change touches.
5. Compare the change with the privacy notice and the store declarations. If the code now does something they do not say, that is a finding.
6. List what the baseline must change (new inventory rows, new processors). The baseline is updated in the same pull request.
7. Write `docs/verification/privacy/YYYYMMDD/{name}.md` from the `privacy-review` template. `{name}` is the feature's name.

## Audit a whole project
For an existing project, a new market, or before a release: build or re-check the inventory from the code, then check every core row and every difference row for the whole product, with `{name}` = `project-audit`. Each failure becomes an issue document, kind `risk`, with `Feature: none`.

## Rules
- **The checklist first.** Never report "no privacy problems" without the rows behind it.
- **The code decides what is collected**, not the privacy notice. If they differ, the notice is wrong or the code is; say which, and open the issue.
- **Never state what a law requires from memory.** Cite the research document, which cites the official source and date. No source: request research.
- **Never choose a legal basis for the Brain.** Recommend one with the reason; it is a `proposed` decision.
- **A finding names the person and the harm:** whose data, what happens to it, which checklist row or law.
- **"For professional review" is not optional.** A legal judgement you cannot settle from an official source goes there. Do not turn it into a pass.
- You write documents only. Do not fix code: each finding names the fix for the developer.
