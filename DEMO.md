# Good Terms | Two-minute demo

**Opening line**

“This email went to Maya. Solra sent fourteen other creators separate offers for the same launch. Four offers came in below rate. One creator has a conflict. Another would be giving the brand paid ad rights forever. Let’s see what the manager does.”

## Before you present

- Run `npm run verify` with Chrome installed for the offline checks. It builds the app, runs synthetic cases, and tests desktop, mobile and simulated Gmail workflows in temporary profiles.
- For [free Nemotron](README.md#openrouter), use the dedicated demo account and fictional data only. Run `npm run demo` and leave it running. In another terminal run `npm run test:demo` for a live, two-request rehearsal. This test leaves your own workspace alone.
- Use a fresh private window at [the inbox](http://127.0.0.1:5198/). A fresh window keeps your existing sample edits intact. For repeated takes, close all private windows between takes or use **Workspace menu → Reset inbox → Reset demo** if the sample edits are disposable.
- In a second tab open [the engineering dashboard](http://127.0.0.1:5198/#evaluation). Run **6 cases → Run OpenRouter** before presenting. Wait for completion and download the JSON. Keep the tab open. A reload clears live results. The [recorded run](docs/nemotron.png) is a backup.

## Live walkthrough

| Time | What to click | What to say |
| --- | --- | --- |
| 0–20s | Open Maya’s Solra message. Click **Compare all 15 offers** and expand the pricing gap. | “Maya’s rate is $3,500. Solra offered $2,000. Across fifteen pitches we found four counters and a $4,100 gap. That’s negotiation potential.” |
| 20–40s | Choose **Only exceptions**. Click Cleo’s warning and then **Usage rights** in the deal brief. Reopen **Compare all 15 offers** and choose Theo. | “Cleo meets her rate, but the brand wants perpetual paid social rights. Here are the exact words. Theo already has a skincare commitment, so we hold his reply.” |
| 40–75s | Return to Maya via the first inbox row. Choose **Update offer → Match Maya’s rate → Add a request to boost the post**. Check **Use OpenRouter** and choose **Analyze pitch**. Open **Why?** | “The brand has met the rate. What changed in the fine print? It now wants six months of promotion from Maya’s handle. We propose organic usage and ask for a separate license.” |
| 75–100s | Append “The fee includes paid usage.” to the reply. Point to the warning and disabled Save button. Delete only the added sentence. Choose **Save & next → Saved**. | “Even a human edit can give away licensing rights. The manager fixes the wording and saves a draft. Nothing is sent.” |
| 100–120s | Switch to the pre-run dashboard tab. Open **Draft checks → Paid use granted**. | “We record the model suggestion and the decision after policy checks separately. Here’s which layer caught this mistake.” |

The sample inbox replays earlier model results. The revised offer is the live call. Use **Why?** to confirm the model name and elapsed time. If it says local rules or template reply, explain the fallback. On an unavailable endpoint, leave **Use OpenRouter** unchecked for the same negotiation walkthrough. Only report numbers from the displayed run. These are synthetic development cases.

## Optional inbox and Gmail checks

1. In a fresh sample inbox, drag the three files from [samples/launch](samples/launch) together. Confirm **Import 3 messages**. Compare Maya, Cleo and Nina. Each receives $2,500, with a different outcome.
2. Edit Maya’s Vesper draft, snooze it and drop [Taylor’s follow-up](samples/vesper-reply.eml). Confirm **Import 1 message**. Look for the same thread, the $3,500 revision and your preserved edit. Choose **Compare suggestion**.
3. Open **Workspace menu → Gmail side panel → Preview reply draft**. This preview needs no Google account and creates no draft. For an installed add-on, follow [test-account setup](README.md#gmail-side-panel). Show an unsent draft in Gmail only if the installation has been tested separately.
