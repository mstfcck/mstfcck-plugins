---
name: market-research
description: How to hunt the market for a product or feature - map competitors, profile them, collect the voice of the user from stores and communities, judge the strength of the evidence, and turn it into gaps, table stakes and roadmap recommendations. Use at project start, when evaluating a significant idea, before roadmap changes, and when market documents are older than six months.
---
# Market research

Follow `team-charter` and `docs-system`. The output is evidence the team acts on, in `docs/market/`.

## Hunt procedure
1. **Frame.** Write the question and the decision it serves. Read the brief: users, platforms, regions. The first hunt runs before a brief exists: take users, platforms and regions from the discovery answers of the product-strategist.
2. **Map competitors.** Find three kinds: direct (same job, same platform), indirect (same job, other way), substitutes (what people do today instead, including "nothing"). Search each target platform's store, the web, and "alternative to <known product>" discussions. List all in `docs/market/overview.md`; mark the 3 to 6 that matter most.
3. **Profile** each important competitor in `docs/market/competitors/{name}.md`: platforms, price and model, store rating and review count, last update, features, what users praise, what users complain about.
4. **Voice of the user.** Read real users, not marketing:
   - store reviews: read the most recent, and the 1 to 3 star ones, per platform;
   - communities: Reddit, X, forums, Hacker News, the product's issue tracker or support forum;
   - feature requests and "why I left" posts.
   Group what you read into themes. Count how many times each theme appears and from how many sources.
5. **Judge the signal.** Strong: a theme repeated by many users in two or more independent sources. Medium: repeated in one source. Anecdote: one or two voices. Report the grade with every theme.
6. **Synthesize** in the overview: table stakes (what every product must have), gaps (wanted, badly served), threats (strong incumbents, platform owners, legal pressure), and recommendations for the roadmap, each linked to its evidence.
7. **Leave a report for every hunt** in `docs/market/reports/YYYYMMDD/{name}.md`, from the `market-report` template: the question, the answer, "Sources searched" and "Limits". The overview and each competitor document link to the report their facts come from.

## Rules
- Every fact carries its source URL and the date checked. Ratings carry the store, the country and the review count.
- Report what you searched and how much you read (the "Sources searched" table of the market-report). A hunt nobody can repeat is an opinion.
- Disconfirm: search for evidence against the Brain's idea as hard as for evidence in favour.
- Popularity is not quality and absence is not opportunity. An empty market can mean no demand. Say which you think it is, and why.
- Quotes: one short sentence at most, with its URL. Summarize the rest in your own words.
- Public pages only. No logins, no paywall or bot-block bypass. Record unreachable sources under "Limits" in the market-report.
- Market documents older than six months are `outdated` until re-checked.

## How the team uses it
- The brief's "Market position" and the roadmap's "Why now" column link to market documents.
- The product-strategist cites market evidence in every feature evaluation.
- The uxui-designer reads competitor profiles before proposing concepts: follow conventions users know, fix the pains they report.
