# Core privacy checklist

Built on the principles of the EU General Data Protection Regulation (Regulation (EU) 2016/679). The article numbers point to where the principle comes from; they were checked against the regulation's table of contents on 2026-12-04. The wording is the team's own, not the law's. A row is a check on the product, not a statement of what any law requires in a given market: the baseline's research decides that.

Results: pass / fail / not applicable / not verifiable.

## P1 Purpose and minimisation
| ID | Check | GDPR |
|---|---|---|
| P1.1 | Each piece of personal data the change collects or creates has a row in the data inventory with a stated purpose. | Art. 5, 30 |
| P1.2 | Nothing is collected that the purpose does not need. Optional fields are optional in the code, not only in the label. | Art. 5 |
| P1.3 | Data is not used for a purpose other than the one in the inventory. A new purpose is a new inventory row and a new decision. | Art. 5, 6 |
| P1.4 | The defaults protect the person: sharing, public visibility, tracking and marketing are off until the person turns them on. | Art. 25 |
| P1.5 | Where the purpose works without knowing who the person is, the data is anonymous or pseudonymous. | Art. 5, 25 |

## P2 Legal basis and consent
| ID | Check | GDPR |
|---|---|---|
| P2.1 | Each purpose has one legal basis in the inventory, accepted by the Brain. | Art. 6 |
| P2.2 | Where the basis is consent: the person takes a clear action, for one named purpose, before the processing starts. No pre-ticked box. Not bundled with the terms of service. | Art. 4, 7 |
| P2.3 | Withdrawing consent is as easy as giving it, and the code stops the processing when it is withdrawn. | Art. 7 |
| P2.4 | The product stores who consented, when, and to which version of the text. | Art. 7 |
| P2.5 | Cookies, trackers and third-party SDKs that the service does not strictly need do not run before the choice the market's law asks for. | ePrivacy rules; see the research |
| P2.6 | Marketing messages go only to people the market's law allows, and every message has a working opt-out. | Art. 21; see the research |

## P3 Transparency
| ID | Check | GDPR |
|---|---|---|
| P3.1 | The privacy notice names: who is responsible, each purpose and its basis, who receives the data, how long it is kept, the person's rights, transfers to other countries, and how to complain. | Art. 13, 14 |
| P3.2 | The notice is shown at or before collection, in every supported language, in plain words. | Art. 12 |
| P3.3 | The notice and the app store declarations match what the code does after this change. | Art. 5, 13 |

## P4 The person's rights
| ID | Check | GDPR |
|---|---|---|
| P4.1 | A person can get a copy of their data. The copy includes the data this change adds. | Art. 15 |
| P4.2 | A person can correct their data. | Art. 16 |
| P4.3 | A person can have their data deleted. The deletion reaches the data this change adds, and the third parties that received it. | Art. 17, 19 |
| P4.4 | A person can export their data in a common machine-readable format, where the law gives that right. | Art. 20 |
| P4.5 | A person can object to, or restrict, a use of their data where the law gives that right. | Art. 18, 21 |
| P4.6 | A written process answers a request inside the time limit the market's law sets, and checks who is asking before it answers. | Art. 12 |

## P5 Retention and deletion
| ID | Check | GDPR |
|---|---|---|
| P5.1 | Each piece of data has a retention period in the inventory. "Forever" needs a reason. | Art. 5 |
| P5.2 | The code deletes or anonymises the data when the period ends: the main store, and also logs, analytics, caches, search indexes, exports and files. | Art. 5, 17 |
| P5.3 | Deleting an account deletes or anonymises the person's data. What a law requires the product to keep is listed with that law. | Art. 17 |
| P5.4 | Backups: the inventory says how long deleted data stays in them. | Art. 5 |

## P6 Sharing, processors and transfers
| ID | Check | GDPR |
|---|---|---|
| P6.1 | Every third party that receives personal data (SDK, API, analytics, crash reporting, e-mail, payments, AI provider) is in the inventory. | Art. 28, 30 |
| P6.2 | Each third party gets only the fields its job needs. | Art. 5, 25 |
| P6.3 | A contract that covers data processing exists with each third party. | Art. 28 |
| P6.4 | Where data leaves the region, the inventory names the country and the legal mechanism for the transfer. | Art. 44 to 49 |
| P6.5 | Personal data sent to an AI model provider: the inventory says which data, and whether the provider may train on it or keep it. | Art. 5, 28 |

## P7 Special cases
| ID | Check | GDPR |
|---|---|---|
| P7.1 | Special categories of data (health, biometrics, religion, political opinion, sexual orientation, and the like) are collected only with the condition the law asks for, recorded in the inventory. | Art. 9 |
| P7.2 | Children: the product knows the age rule of each market and does what it asks. | Art. 8; see the research |
| P7.3 | A decision made only by software that has a legal or similarly serious effect on a person: the person can get a human to review it and an explanation. | Art. 22 |
| P7.4 | Processing that is likely to be high-risk (large scale, special categories, systematic monitoring, new technology) has an impact assessment, or a flag for the Brain to get one. | Art. 35 |

## P8 Protection of personal data
| ID | Check | GDPR |
|---|---|---|
| P8.1 | The security review covers this data (ASVS V14 and the chapters it touches), or the feature says why `security: none`. | Art. 32 |
| P8.2 | No personal data beyond the inventory in logs, error messages, analytics events, URLs or crash reports. | Art. 5, 32 |
| P8.3 | Test data, fixtures, seeds and screenshots hold no real person's data. | Art. 5, 32 |
| P8.4 | A written procedure says how a data breach is detected, who is told, and inside which time limit the market's law sets. | Art. 33, 34 |
| P8.5 | Staff, admin and support access to a person's data is limited to who needs it, and logged. | Art. 5, 32 |

## P9 Accountability
| ID | Check | GDPR |
|---|---|---|
| P9.1 | The data inventory is updated in the same change. | Art. 30 |
| P9.2 | The technical design's "Privacy" section says what data the design touches and how it meets this checklist. | Art. 25 |
| P9.3 | Every legal judgement in this review that is not settled by an official source is listed under "For professional review". | Art. 24 |
