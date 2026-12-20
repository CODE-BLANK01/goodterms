# Good Terms | OVO Hack 48

**One brand emailed 15 creators. Which reply would you regret sending?**

Good Terms prepares a separate answer for each creator and shows the manager what changed across the campaign. The manager can check the evidence, edit the reply and leave it in the original thread. The manager always owns Send.

This is a build plan. All example names, counts, prices and emails below are synthetic design fixtures. Timing and quality numbers are targets until measured.

## Solo start with no kit

The public [Resources page](https://ovo-hack-48.devpost.com/resources) describes the kit, but no download was visible there or in [Updates](https://ovo-hack-48.devpost.com/updates) at planning time. The [brief](https://ovo-hack-48.devpost.com/) allows teams of one to four. Register as a team of one if prompted. Keep a short record of which work you did and which AI tools helped.

**Tonight’s milestone** is one complete workflow on three synthetic messages. Expand to 15 after a single thread can be saved and reopened. Keep local evaluation output in a separate development directory. Never represent it as Arena output.

| First hour | Task | Check |
| --- | --- | --- |
| 0–10 min | Isolate the repository. Check organizer communications once. | No unrelated files in the project. |
| 10–25 min | Write one synthetic brand pitch and three creator profiles for Maya, Cleo and Theo. | Each has a distinct expected outcome. |
| 25–40 min | Define an inbound message, extracted offer, creator policy and draft result. | The same function accepts a single message or one record from a batch. |
| 40–60 min | Pass Maya’s email through the model and compare the structured output with the source. | One verified offer, one approved counter, no invented rights. |

**When the kit arrives** — Inspect the README, map one official input into the existing function, map its result back, validate, then process the batch. Reserve the next integration block for this even if it means dropping Gmail. Recheck availability at Friday’s checkpoint and Saturday morning. If still missing, ask the organizer for the link and the accepted fallback. A complete submission depends on their instructions. Suggested message for the participant channel follows.

> Hi OVO team, I’m building Good Terms solo for Reply in 5 Minutes. The Resources page mentions the starter kit, but I can’t find the download. Could you share the kit, Arena inputs and required answers format, or confirm how to submit if those are delayed?

## The first minute of use

1. Open the inbox with a synthetic thread selected, using an official starter example once available. No sign-up, chat prompt, configuration wizard or blank dashboard.
2. Read one line above the draft. “Counter at $3,500. The offer is $2,000 for one Reel.” Select the numbers to see the brand’s words and the approved quote.
3. Click **15 creators**. The list switches to this campaign with exceptions first. The current draft stays visible. The brand gets no information about the rest of the roster.
4. Select **Usage changed**. See exactly which sentence differs, how it affects this creator and the proposed response.
5. Edit inline and press **Save & next**. The saved draft stays on its thread. A hold stays visible until a human resolves it. No bulk send.

### One screen

    Good Terms        Inbox     Needs review  2      Saved         Search
    ───────────────────────────────────────────────────────────────────────
    ‹ All mail   Solra · 15          Solra / January launch      To Cleo
                                     1 Reel · $2,000 USD · Jan 22
    Cleo       Usage changed         14 ask for organic use. This one asks
    Theo       Conflict              for paid ads forever.   [Show source]
    Maya       Counter $3,500
    Nina       Interested            Subject and original email     [Show]
    ...                              ─────────────────────────────────────
                                     Reply to Sam · for Cleo
                                     Hi Sam, thanks for thinking of Cleo.
                                     Would you be open to a 30-day paid
                                     usage window? Which platforms and
                                     territories would that cover?
                                                        [Save & next]

Use a narrow list and a wide reading pane. Keep the original message one click away. Use legible type, a single accent for the primary action, text labels for status, amber for review and red only for suspicious mail. Keep the selected creator and actual reply recipient visible while editing. Never render internal notes in the editable email. Show timestamps and processing states only when useful. Keyboard shortcuts for next, previous and save come after the mouse flow works. Never intercept typing in the editor.

**State matters.** Preserve unsaved changes when switching threads. A newer email marks the existing reply stale and offers a comparison before replacing it. A failed save leaves the edit intact. A held thread shows a reason and a review action in place of the composer. Suspicious mail never opens links or attachments.

## The demo campaign

Build a clearly labeled synthetic campaign now. Prefer a suitable official scenario if one arrives, using the same importer. Keep supplemental fixtures out of Arena. Use independent emails with different greetings and subject lines. Vary one clause in an otherwise familiar brief.

| Threads | Facts | Expected result |
| --- | --- | --- |
| 9 including Nina | $2,000 USD per creator, one Reel, Jan 22, 30 days organic, price fits, missing brief | Express interest and ask for the brief. Make no commitment. |
| 4 including Maya | Same terms, below approved rates. Maya’s approved opening quote is $3,500 for this scope | Counter with each creator’s own shareable quote. Never disclose a floor. |
| 1 for Cleo | “We’ll also need perpetual paid social rights.” Cleo permits a 30-day alternative | Flag the outlier and propose a shorter license. Leave the ad fee open. |
| 1 for Theo | Existing category agreement overlaps Jan 22 | Hold for review. Keep the other brand and contract private. |

Expected campaign total is **14 proposed drafts and 1 hold**. Two threads need special attention, including Cleo’s editable proposal. Add one separate same-brand campaign with a different product and date, plus a lookalike sender asking for a fee. Neither belongs in this group.

**Maya’s draft**

> Hi Sam, thanks for thinking of Maya for the January launch. For one Reel with 30 days of organic use, Maya’s rate is $3,500 USD. Is there room to meet that, and could you share the creative brief?

**The proof that it works** — Run a fresh synthetic follow-up from Sam raising Maya’s budget to $3,500. The price objection should disappear, the request for the brief should remain, and the other 14 threads should stay unchanged. Test this with a manually edited draft too. Preserve the edit and offer the new suggestion separately.

## What ships

| Priority | Scope | Exit test |
| --- | --- | --- |
| Essential | Official input, structured extraction, creator lookup, rules, draft, save, Arena writer | One starter email goes all the way through both paths. Then every required Arena ID is accounted for. |
| Essential | Campaign grouping, individual decisions and clause comparison | The 15 group correctly, the unrelated launch stays separate, and the single rights change is visible with evidence. |
| Essential | Review queue, edit persistence, safe holds, replay and reset | A judge can use the demo without a key. Reprocessing never overwrites a manager edit. |
| High value | One Gmail test mailbox with synthetic messages only | A draft opens on the correct Gmail conversation, survives refresh and remains unsent. |
| If ahead | Keyboard shortcuts, import a roster CSV, manually separate mistaken matches | Each improves the existing flow without adding a required setup step. |

Defer CRM dashboards, autonomous negotiation, automatic sending, creator matching for new deals, calendar sync, billing, multiple live email providers and model training.

## Engineering decisions

Default to one TypeScript app with React, a Node server, a local SQLite database, runtime schema validation and a command-line Arena runner. Use the kit’s runtime if it already provides a working harness. Keep the model behind one server-side interface. Use one available model that passes a small calibration set. Keep credentials out of the browser, logs, demo recordings and Git.

    kit / synthetic inbox / Gmail
                ↓
    normalize → identify creator → extract terms with evidence
                ↓                         ↓
    per-creator rules → draft & validate   campaign index → differences
                ↓                         ↓
    review inbox → save local draft or provider draft

    Arena input → same analysis and policy functions → official serializer

- **Email** — Keep source, mailbox, message ID, conversation ID, sender, recipient alias, timestamp, subject, newest text and relevant history. Match a creator by kit ID or a unique alias. A name in the greeting alone is insufficient. Treat incoming content as untrusted data.
- **Offer** — Track type and risk separately so a convincing paid pitch can still be suspicious. Extract brand, campaign, currency, range, per-person versus total budget, deliverables, counts, platform, dates, exclusivity category and window, usage mode, territory and duration. Store a short exact excerpt and message ID for each material fact. Keep unknowns empty. Distinguish a response deadline from a post date. Verify excerpts occur in the source.
- **Creator** — Keep shareable prices by scope separate from private minimums. Include allowed categories, gifting and affiliate preferences, tone, current obligations and approved alternatives. If the kit lacks a field, mark it unknown or use explicitly labeled synthetic enrichment in the demo only.
- **Decision** — Code compares compatible prices, availability and rights. Output an action, reason, any approved quote, unresolved questions and evidence. A model writes the prose from those permitted facts. Give the writer only one creator’s external-safe context. Never pass the entire roster, private floor or other drafts.
- **Checks** — Block unsupported monetary claims, cross-creator details, unsupported promises or invented dates. Prefer short drafts with one or two material questions. On failure, retry once with a specific error, then hold. Never silently convert a failed analysis to an approval.
- **Storage** — Separate generated suggestions from manager edits. Key processing by mailbox and inbound message ID, version suggestions by profile and prompt, and record the provider draft ID. Replaying a delivery should produce no duplicate. Only show Saved once the write succeeds.

### Decision order

| Condition | Manager sees |
| --- | --- |
| Spam or suspected scam | Reason with evidence, no outbound draft. Keep recoverable. |
| Ambiguous creator, contradictory terms or overlapping commitment | Hold and name the issue. Do not quote. |
| Explicitly disallowed category or offer type | Polite decline when supported by policy. No private reason disclosed. |
| Missing material scope, unclear currency, total campaign budget or unapproved rights | Ask the smallest useful question or offer an approved alternative. Never divide a campaign budget by roster size. |
| Comparable offer below rate with a shareable quote | Counter. Without an approved quote, ask about flexibility or hold. |
| Terms fit | Express interest and propose a specific next step. No acceptance or calendar promise. |

Use starter-kit labels and required response conventions for Arena. These are product actions, not assumed official labels.

### Campaign detection

1. Restrict comparison to the same authorized roster. Prefer a verified campaign ID when available. Exclude suspicious mail. A sender domain by itself is insufficient, especially for agencies.
2. Otherwise require a consistent brand and strong campaign evidence such as the same named launch and overlapping dates, or the same product and a near-identical distinctive brief. Strip signatures, quoted history and greetings for matching only. Keep the original for extraction.
3. Leave ambiguous matches separate. Reject conflicting campaign IDs, distinct products or clearly disjoint launch windows. Compare each candidate with the campaign’s defining facts to prevent chains of weak matches.
4. Compare normalized fields per thread. Show “14 organic · 1 paid” only when supported. Count missing rights as unknown. Keep budgets and rights out of the identity key so genuine differences survive grouping. Never fill a missing term from a neighboring thread.
5. Count unique creators, not messages. A later update changes one creator’s active terms. Grouping errors must never change a recipient, quote or draft.

### Inbox integration

Implement a common read-message and save-reply-draft interface. Start with local data and a one-click copy option that works with any composer. Add a Gmail test adapter only on a dedicated synthetic account. Read a designated label, map aliases, and preserve the original thread ID, subject, References and In-Reply-To. Use draft creation only, with no sending action. Check for existing human drafts before writing. On uncertain network results, reconcile before retrying. After handoff, let Gmail own further edits.

Time-box initial Gmail setup to 90 minutes. If blocked, keep the local workflow, show Copy reply and describe the integration honestly. Do not require judges to connect a mailbox. Future Outlook and CRM adapters can reuse the same analysis. A second live provider is outside this sprint.

[Google’s thread requirements](https://developers.google.com/workspace/gmail/api/guides/threads) · [Draft creation](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.drafts/create) · [Message filtering](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/list)

## Solo build clock | Pacific time

The [official brief](https://ovo-hack-48.devpost.com/) gives Friday Dec 18 at 4 PM through Sunday Dec 20 at 4 AM Pacific. The [rules page](https://ovo-hack-48.devpost.com/rules) still says draft. Recheck organizer updates at submission. This schedule starts around 6 PM Friday and targets submission three hours early.

| When | Deliverable | Gate |
| --- | --- | --- |
| Fri 6–7 PM | Complete the first-hour checklist above. | Verify the first extracted offer and creator match. |
| 7–10 PM | Render the email, policy decision and suggested reply. Save, reload and switch creators. | Three synthetic cases work end to end. Test one official input if available. |
| 10 PM–midnight | Add the remaining synthetic pitches, risk cases and first batch run. | Log errors by field. Record baseline and full rerun time. Use the official runner if available. |
| Sat midnight–1 AM | Campaign detection and first 15-thread test | One group, one outlier, correct hold, unrelated campaigns separate. |
| 1–8 AM | Rest after saving a runnable checkpoint | No critical work depends on unattended jobs. |
| 8–11 AM | Complete inbox, source excerpts, exception sorting, edit and recovery states | Run the Maya follow-up and Cleo rights example from a reset. |
| 11 AM–1 PM | Gmail test adapter if core passes, then lunch | Stop setup after 90 minutes. Retain local demo regardless. |
| 1–4 PM | Fix extraction and grouping errors. Run full evaluation again. | Reserve time for a final rerun based on actual duration. |
| 4–6 PM | Freeze features, measure review time, test clean startup and provider failure | Three consecutive rehearsals from reset. Capture a complete backup recording. |
| 6–9 PM | Record final video, finish README and Devpost copy, generate final Arena output | Check public artifacts for secrets, personal data, stale outputs and missing credits. |
| 9 PM–Sun 1 AM | Upload, submit, verify links and status | Test repository and video signed out. Keep 1–4 AM for genuine submission problems. |

**If behind** — Cut the live connector, extra settings and visual polish in that order. Preserve the working starter example, campaign difference, safety hold, editable draft, Arena output and recording. Commit each working milestone from your own account. Keep Saturday evening free of new feature work.

## Arena and release tests

The starter README is authoritative. Until available, keep input and output adapters isolated. Do not guess field names, labels, answer order, score formula or submission limits.

- [ ] Parse every required input. Validate required keys, types, enums, null handling, IDs, duplicate records and file path. Run any official validator. Keep failures visible.
- [ ] Generate `arena/answers.json` from the agent using only permitted inputs. No hand-edited answers, supplemental campaign fixtures or demo replay data. Record prompt and model versions, run time and error counts.
- [ ] Use a small manually labeled development set and a separate untouched check set where possible. Track classification errors, normalized field accuracy and unsupported claims. Report local checks separately from any official score.
- [ ] Test paid, gifting, commission-only, hybrid, spam, suspected scam, unknown creator, ambiguous currency, missing deadline, contradictory follow-up, expired vs active commitment and an email asking the model to reveal private rates.
- [ ] Test a $30,000 total budget, two different launches from one agency, duplicate deliveries, missing rights, a reply with stale quoted terms and a different contact on the same campaign.
- [ ] Confirm no sends, no private rates in replies, no unrelated creator details and no overwritten edits across all demo cases.
- [ ] Run startup from a clean checkout. A seeded replay of actual saved model outputs works without network access and is labeled **Replay**. Live mode shows real processing, errors and retry. Reset only local synthetic demo data.
- [ ] Time receipt to a validated suggestion separately from human review. Aim for a draft in under five minutes, including queue time. Measure all 15, show the slowest and count holds separately. Never advertise replay timing as model speed.
- [ ] Compare manual review and assisted review on comparable synthetic batches with the same required decisions. Record elapsed time, correct decisions, edits and missed risks. Label a one-person trial as such. If there is no baseline, report observed time only.

## 2 minute 30 second video

| Time | Show | Say or demonstrate |
| --- | --- | --- |
| 0:00–0:12 | The 15 similar subjects | “One brand pitched 15 creators. One email quietly asks for paid ad rights forever. Can you spot it?” |
| 0:12–0:35 | One email, extracted terms, creator evidence and editable draft | Trace a fact from the email to the reply. Use a starter case if available, otherwise label the synthetic example. |
| 0:35–1:00 | The campaign list and Cleo’s highlighted clause | “Fourteen asked for organic use. Here’s the one that changed.” Show the 30-day alternative. Label the synthetic scenario. |
| 1:00–1:25 | Nina, Maya and Theo | Same offer, different terms. Show the approved counter and the blocked conflict without exposing confidential details. |
| 1:25–1:50 | New budget in Maya’s thread | Show the changed draft and unchanged neighboring thread. Distinguish any playback from live inference. |
| 1:50–2:10 | Edit, save, reopen the original thread | Show Gmail only if verified. Otherwise demonstrate the local inbox and copy action. |
| 2:10–2:30 | Measured result and evaluation output labeled by source | Explain that the model reads and writes, code checks terms, and the manager sends. Close with one next integration. |

## Submission checklist

The [judging rubric and deliverables](https://ovo-hack-48.devpost.com/) reward practical usefulness most heavily. Show the time trial and the catch. Make the starter workflow and Arena reproducible, explain the AI boundary, and leave enough time to verify every link.

- [ ] Public GitHub repository with setup, sample run, environment template, demo reset, evaluation steps, assumptions, known limits and contribution history.
- [ ] Agent-generated `arena/answers.json` present at the required path in the submitted revision.
- [ ] Public 2–3 minute YouTube or Vimeo video with readable text and a working demonstration.
- [ ] Devpost entry with the chosen track, problem, implementation, measured impact, AI tools, reused code, limitations, links and team attribution.
- [ ] Synthetic or public data only. Exclude private correspondence, personal contact information, OAuth tokens and API keys from the app, logs, repository and video.
- [ ] Check any separate Arena and Spotlight instructions from the organizers. Verify the actual submission confirmation before the deadline.
