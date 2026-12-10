# Discovery checklist

Give every item a status: Decided / Assumed / Unknown / N/A. Record each answer in the section of `docs/product/brief.md` that has the item's name; where the brief has no such section, the item says where it goes. Items marked (research) must be verified against current official sources, with URL and date.

## 1. Problem and value
- Who has the problem, how do they solve it today, why is that not good enough?
- What existing products do this, and what do their users praise and complain about? (market-hunter) What is different here?
- Is this for the Brain alone, a small group, or the public?

## 2. Target users
- Age group: children, teens, adults, elderly, mixed. Children in scope changes privacy law, store category, content rating, ads and design.
- Expertise: general public or domain experts?
- Context of use: phone on the go, desk, TV from the sofa, car, shared family device?
- Accessibility needs beyond the baseline?

## 3. Platforms
- Which platforms and form factors: phone, tablet, TV, desktop, web, watch, car?
- Per platform (research): store review rules that affect this kind of app, minimum OS and device, required APIs and entitlements, input method (touch, remote / D-pad, keyboard, pointer), design guidelines, distribution (store, sideload, web).
- Native per platform, cross-platform framework, or web? Why?
- Which platform first, and what do the others cost later?

## 4. Users and tenancy
- No account, single user, profiles on one device, multi-user accounts, or multi-tenant (organizations)?
- How many users and how much data, now and in one year? A rough number is enough. It decides what is well-engineered and what is over-engineering for this product.
- Roles and permissions? Parental controls?
- Sign-in method, account recovery, account deletion (required by some stores - research).

## 5. Languages and regions
- Supported locales at launch and later. Default locale.
- Right-to-left languages? Non-Latin scripts?
- Regional differences: formats, content, pricing, law.
- Who translates, and how are translations kept current?

## 6. Legal and compliance (research; flag for professional review)
- Markets: in which countries and regions is the product offered to users, now and planned? The Brain decides; they go into the brief.
- Privacy: which laws apply in those markets (for example GDPR, KVKK, CCPA), what personal data is processed, consent, privacy notice. Details go into `docs/privacy/baseline.md` (`privacy-compliance`).
- Children's data rules if children can use it.
- Content rights and licensing: does the app distribute, link to, or only play user-supplied content? Store policy on this.
- Accessibility law that applies to the product and market.
- Third-party licences: open-source, codecs, fonts, SDK terms.
- Payments: store billing rules, tax.
- Encryption / export declarations required by stores.

## 7. Accessibility
- Who must be able to use the product, and with what: screen reader, text scaling, captions, remote-only or keyboard-only use, reduced motion. It goes into the brief's "Accessibility target".
- The level is not a discovery answer: the uxui-designer picks it in `docs/accessibility/baseline.md` (WCAG 2.2, AA at least) and tells the Brain.

## 8. Data, backend and offline
- Where does data live: device only, user's cloud, our backend?
- Sync between devices? Conflict handling? Backup and restore?
- Works offline? What degrades?
- Retention and deletion.

## 9. Security
- What is sensitive (credentials, tokens, URLs with secrets, payment)? Where is it stored?
- Threats that matter for this product. Abuse cases.
- Which OWASP ASVS level fits (1, 2 or 3)? The Brain decides, through one `proposed` decision; it goes into `docs/security/baseline.md`.

## 10. Business model
- Free, paid, subscription, ads, donations, none (personal)?
- Running costs: servers, APIs, licences, store fees. Who pays at 10 users and at 10,000?

## 11. Technical feasibility (research)
- Formats, protocols, codecs, DRM or hardware features the idea depends on: supported on every target platform?
- Third-party services or APIs: terms, limits, price, stability.
- Performance limits on the weakest target device. What must feel fast, as numbers; they go into `docs/performance/budget.md`.
- What is the hardest technical part, and has it been proven with a spike?

## 12. Operations
Recorded in: a research document; what limits the product goes into the brief's "Technical constraints" and "Risks".
- Updates, crash reporting, analytics (and their privacy impact), support channel.
- Who maintains it, and how much time is realistic?

## 13. Name and brand (research)
Recorded in: a research document; a name that is not free goes into the brief's "Risks".
- Is the name free: app stores, domains, social handles, package registries? Is it a registered trademark in the target regions?
- Does the name work in every supported language (meaning, pronunciation, characters)?

## 14. Release and store presence (research)
Recorded in: a research document for the store rules; the checks themselves go into each release document (`docs/releases/`).
- Per store: listing text, screenshots and video in every supported locale; age rating; privacy declarations; export declarations.
- Review time, rejection risks for this kind of app, and the rules for updates.
- Beta channel, staged rollout, rollback.

## 15. Scope and success
- The smallest version worth using. Explicit non-goals.
- How do we know it works: one measurable signal.
