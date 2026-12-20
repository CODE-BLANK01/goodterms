# Good Terms

**Which reply would you regret sending?**

Good Terms helps talent managers review brand offers across their roster. Built for [OVO Hack 48](https://ovo-hack-48.devpost.com/), **Reply in 5 Minutes**.

**Try it in 30 seconds.** Open Maya’s email. Solra offered her $2,000 for a Reel. Select **Compare all 15 offers** to see 14 separate emails to other creators about the same sunscreen launch. Four offers total $4,100 below approved rates. Choose Cleo to see the one request for perpetual paid ad rights. Each creator gets their own decision. The manager reviews every draft. Nothing sends automatically.

[Two-minute demo](DEMO.md) · [Run locally](#open-the-inbox) · [Verification](#verification) · [Separate evaluation results](dataset/README.md#first-run-on-unseen-wording)

![Good Terms inbox with Maya's counteroffer and a campaign exception](docs/inbox.png)

## Open the inbox

Use Node 22.18+ or Node 24+ with npm. Tested on Node 25.6.1 and Chrome. From the project root run

```sh
npm ci
npm run demo
```

Open [the inbox](http://127.0.0.1:5198). No account or API key is required. The seeded inbox replays local model results for 22 fictional pitches. Profile changes and policy checks run in the browser. Nothing sends mail. Use only synthetic examples with this demo.

1. Open Maya’s Solra pitch. Select **Why?** to see why a $2,000 offer gets a $3,500 counter. Click a deal term to highlight the underlying evidence.
2. Select **Compare all 15 offers**. Expand **$4,100 below approved rates** to see four individual gaps, then select **Only exceptions**. The total represents potential negotiation value, with no assumption of recovered revenue. Inspect Cleo’s paid rights request and Theo’s conflict. On a narrow screen use **Compare offers** below the subject.
3. Return to Maya. Edit the draft and use **Save & next**. Find it in **Saved**. Try **Update offer** → **Match Maya’s rate**. Leave the model checkbox off for immediate offline analysis. Compare the revised suggestion with your edit. The other creators’ terms stay unchanged. Reopen the comparison to see the pricing gap fall to $2,600.
4. Select **New pitch** and load the example or import [the sample message](samples/meridian.eml). A manual pitch requires the sender, brand, creator, subject and text. Check the recipient before analyzing. The message menu exports an unsent draft file. Imported test mail includes reply headers. Mail clients differ in how they display unsent files.
5. Choose the avatar → **Reset inbox** to restore the original scenario. Reset clears the sample workspace only. Your own workspace and external drafts stay intact. Use `/` to search and `J` or `K` to move through mail.

![Campaign comparison with usage and conflict exceptions](docs/campaign.png)

## Try a negotiation from start to finish

1. In the sample inbox, drop the three fictional [Vesper pitches](samples/launch) onto the inbox together. You can also select them together under **New pitch** → **Import .eml**. Expand a row to inspect its text and choose **Import 3 messages**.
2. Open Maya’s Vesper offer and select **Compare all 3 offers**. The same $2,500 offer falls below Maya’s rate, meets Cleo’s rate and comes with perpetual paid rights for Nina.
3. Edit Maya’s draft. Add a **Private note** in the deal brief, then select the clock to snooze the conversation.
4. Drop [Taylor’s revised offer](samples/vesper-reply.eml) onto the inbox and confirm the import. The same thread returns with a $2,500 → $3,500 change. Review the earlier message, compare the preserved edit with the new suggestion, then save your choice. Nothing is sent.

![Reviewing three creator matches and a skipped duplicate](docs/import.png)

## Your workspace

Choose **Sample inbox** in the top right → **Create workspace**. On a phone, tap the manager avatar. Name the workspace, choose a sign-off and add a fictional creator. Set rates and usage days, then add a pitch. **Roster** → **Add creator** adds another person. The workspace menu switches between this roster and the samples. Switching clears the in-memory Gmail connection.

- The workspace name, sign-off, selected thread, pitches, notes and drafts are stored in this browser on this origin. Clearing site data removes them. Anyone with access to the same browser profile can read them. Private notes stay out of model prompts, replies and exports.
- Choose **Snooze** to return a conversation to the top of All mail and Review at a local time. Reminders update while the inbox is open and when you return. They do not send notifications. **Filter messages** → **Snoozed** lets you bring a thread back early.
- **Update offer** records the full revised terms. Review the highlighted changes against the email itself. A change can invalidate an edited draft even when the suggested wording stays the same. Copy, export and Gmail handoff wait for your review.
- A batch accepts up to 30 synthetic .eml files of up to 500 KB each. Each needs a unique Message-ID and a single matching recipient such as `maya.chen@roster.example`. The import preview uses local rules. Repeated IDs and unmatched messages are skipped. Use the individual import form to assign an unmatched recipient.
- For a direct reply, import the original first. The In-Reply-To header must identify the latest message from the same sender to the same creator. Include the full new terms without quoted history. Import one revision per thread at a time. This matching applies to .eml imports only.

![Revised offer, private note and preserved draft](docs/revision.png)

## Creator roster

Search by specialty, name or niche. Try “boxing” for Jordan or “concert makeup” for Nina. Select a creator to see their short bio and edit their terms. The portraits and bios are fictional. They do not change pricing or deal decisions.

![Good Terms roster with 15 individual portraits](docs/roster.png)

## A counteroffer with a catch

Open Maya’s original Solra message. Choose **Update offer** → **Match Maya’s rate** and **Add a request to boost the post**. Analyze the revision. The fee reaches $3,500, but the media buyer now wants to promote the Reel from Maya’s handle. The inbox quotes that request, flags the second usage exception across the roster and proposes separate licensing.

Edit the reply to say “The fee includes paid usage.” The review warning holds Save, Copy, Export and Gmail handoff. Replace it with “The fee excludes paid usage.” The warning clears. Your changes stay editable in the browser.

Rule checks look for unsupported prices, licensing grants, longer usage, commitments and internal pricing language. **Review with OpenRouter** or **Review with Ollama** adds an independent model pass. It checks the current reply against the pitch and the policy draft. The reviewer chooses evidence from sentences in the edited text. A model price warning without pricing evidence is shown as a note. Findings only apply to the exact reviewed version. A new edit needs a fresh model review. These checks can miss subtle language or flag a legitimate reply. Read every draft before use.

## Live AI

The Vite development and preview servers run the model endpoints. Serve on loopback. Static builds can run the inbox, replays and rule evaluations offline. A public deployment would need an authenticated server with usage limits before enabling model calls.

### OpenRouter

1. Add `OPENROUTER_API_KEY` to the ignored `.env.local` file next to `package.json`. Keep existing Google settings. Never use a `VITE_` prefix for private keys.
2. Hosted inference is pinned to [NVIDIA Nemotron 3.5 Super VL Free](https://openrouter.ai/nvidia/nemotron-3.5-super-vl:free) with strict JSON schemas. A stale `OPENROUTER_MODEL` value is ignored. The default routing excludes providers that collect data. If the free route is blocked by that policy, use a dedicated fictional demo account, review [OpenRouter privacy settings](https://openrouter.ai/settings/privacy) and only if you accept possible provider retention or training, allow free model training on that account and add `OPENROUTER_DEMO_TRAINING=1` to `.env.local`. This removes the per-request exclusion for all hosted commands on this installation. Remove that line and restart to restore the stricter policy.
3. Free requests can be rate limited. If a request fails, the inbox identifies the fallback to local checks. Restart `npm run demo`. Choose **New pitch** → **Load example** → **Use OpenRouter** → **Analyze pitch**. Hosted analysis is opt-in per pitch. **Why?** identifies the provider, elapsed time, proposed action and final policy decision.

The web inbox keeps Gmail and imported .eml content on local rules when OpenRouter is selected. Only opt into hosted calls on fictional data. Hosted analysis shares synthetic subject and message text, the previous offer if present, extracted terms and the approved reply with OpenRouter and its model provider. The reply can include names and proposed prices. **Refine** shares the current draft. Model review shares the source, policy draft and edited draft. The private note field, OAuth tokens and other creators’ records stay out of these requests. Avoid real inbox content and sensitive information.

### Local inference

Without a hosted key, the server uses Ollama at `127.0.0.1:11434` with `gemma3:4b` installed. Set `AI_PROVIDER=ollama` to keep inference local even with a configured key. Set `OLLAMA_MODEL` to use another installed model with structured output support. No weights are included.

### How a reply is built

- The model extracts source phrases, proposes an action and quotes risky clauses. Good Terms rejects unsupported quotes. Local policies check creator rates, scope, licensing, conflicts and unsafe requests. A model suggestion cannot clear a policy hold.
- For eligible pitches, a second pass personalizes the opening and may replace a follow-up question. Code retains the commercial proposal, checks protected terms and falls back to a template if validation or composition fails. A failed read in the inbox falls back to rules.
- **Refine** shows a comparison before replacing a draft. **Why?** distinguishes a live read from a saved replay or rules. Sample creator changes can invalidate a cached draft.
- `npm run cache` replaces `src/cache.json` using the configured model. Run it only with synthetic data. This consumes free model quota.

## Evaluation

The manager workspace has Inbox, Campaigns and Roster. In a separate browser tab open [Evaluation](http://127.0.0.1:5198/#evaluation) for 24 inbox pitches, eight offer revisions and eight edited drafts. It runs the rules locally on the development set. Inspect a row for its message, expected labels, actual output and rationale. The download button exports synthetic results as JSON.

Select **6 cases** for a live spot check or **All 40** to run the full suite with the configured model. Live runs use up to 10 or 72 model requests respectively. **Stop** prevents additional requests. In-flight requests can still use quota. Free routes can hit [rate limits](https://openrouter.ai/collections/free-models). A privacy or capacity block stops the run early. Initial model decisions are shown separately from final decisions after policy. This includes price warnings downgraded to notes. Failed reads and reviews count as misses. Template fallbacks are visible and scored on their output. Export results before leaving the page. These cases were used to build the system and do not estimate accuracy on unseen mail.

![Six live Nemotron cases with the policy decisions and the initial model score](docs/nemotron.png)

## Gmail side panel

Open the workspace menu → **Gmail side panel**. The interactive preview works without a Google account. Choose Maya’s Solra pitch to see the counter, then Cleo’s to see the rights exception and the combined pricing gap. Theo’s conflict puts the reply on hold. Preview edits stay in the dialog and create no Gmail drafts.

![Good Terms setup and a local preview of the Gmail panel](docs/gmail.png)

### Install in a dedicated test account

1. In the workspace menu, open **Gmail side panel** and follow the Apps Script link. Create a standalone project named Good Terms. In **Project Settings**, enable **Show “appsscript.json” manifest file in editor**.
2. Use the two copy buttons to replace the contents of `Code.gs` and `appsscript.json`, then save. Alternatively, `npm run build:addon` writes both sample-roster files to `.local/gmail-addon/`. The browser export includes a snapshot of the selected workspace’s creator names, policy terms and signature. Only share the script with trusted editors. Copy `Code.gs` again after changes. The add-on has its own Google authorization and requires no web client secret.
3. Choose **Deploy → Test deployments → Install → Done**, then refresh Gmail and authorize the test add-on. See [Google’s test deployment guide](https://developers.google.com/workspace/add-ons/how-tos/testing-workspace-addons) for access requirements and removal.
4. Use only fictional incoming messages. Label the thread `GoodTermsDemo`. Expand **Test message format** in the preview to get a matching subject and body. For example, use `[Good Terms] Solra | Sam Parker | Maya Chen | January launch partnership` and the corresponding fictional pitch. Open the latest message and select Good Terms in Gmail’s side panel.
5. Check the contact, offer, creator terms and suggestion. Edit the reply in the card, then select **Open reply draft**. The add-on checks the message again and asks Gmail to [open an unsent reply](https://developers.google.com/workspace/add-ons/gmail/compose). It stops on a changed message, unsafe reply address, newer email, existing draft or blocked decision. If an action fails, check Gmail before retrying.

Google’s [contextual message trigger](https://developers.google.com/workspace/add-ons/gmail/extending-message-ui) runs when the panel is active. The [add-on scopes](https://developers.google.com/workspace/add-ons/concepts/workspace-scopes) allow temporary access to the open thread and compose actions, which can include sending. Good Terms has no send action. It checks the subject and thread label before reading the body. The Apps Script bundle uses the shared policy engine without Ollama, mailbox search, or external API calls. Gmail controls the installed card’s appearance.

The campaign summary covers matching messages opened by this user in the past six hours. Apps Script caches creator indices, review flags, gaps and timestamps under a hashed campaign key. Cache eviction and concurrent access can affect the count. Draft protection also uses a short-lived marker and a per-user lock. The integration tests use simulated Google services. Validate the installed card and permissions with a test account before relying on it.

## Optional Gmail import into the web inbox

Gmail is optional. The automated tests use simulated Gmail responses. Live OAuth and mailbox behavior require a Google project and a dedicated synthetic test mailbox.

1. Enable Gmail API for a test project, configure the OAuth consent screen with the dedicated test user, and create a web OAuth client. Add `http://127.0.0.1:5198` as an authorized JavaScript origin. Use [Google’s browser token flow](https://developers.google.com/identity/oauth2/web/guides/use-token-model).
2. Put the public client ID in `.env.local` as `VITE_GOOGLE_CLIENT_ID=...` and restart. Never put a client secret in client code.
3. In the test mailbox label a synthetic incoming pitch `GoodTermsDemo`. Use the subject `[Good Terms] Solra | Sam Parker | Maya Chen | January launch partnership`. Substitute the fictional brand, contact, exact roster name and subject as desired.
4. Choose **New pitch** → **Gmail** → **Connect test account**. Pick a labeled message and analyze it. Review the text before pressing **Create draft in Gmail**. The ordinary **Save & next** action only saves locally.
5. The connector requests `gmail.readonly` and `gmail.compose`, which cover the mailbox and include permission to send. It only requests up to ten matching messages, checks the selected thread for changes and existing drafts, then calls [draft creation](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.drafts/create) with the [original thread headers](https://developers.google.com/workspace/gmail/api/guides/threads). There is no send action. After handoff, continue in Gmail. Verify the draft in Gmail before retrying a failed write. Concurrent changes can still race the final request.
6. Tokens stay in page memory. Disconnect clears the local token. Revoking Google access is separate. Reset inbox clears imports in the sample workspace. Personal workspace data persists until you clear site data. Test content must be synthetic even when using a test account.

## Verification

The local rules matched **24/24 development cases** after updating one expected action for the USD policy. On a separate first run with ten unseen, Nemotron-written pitches, **9/10 actions** matched. The miss was an unnecessary conflict hold for an approximate date. Run `npm run evaluate:holdout` to see each decision and [read the methodology](dataset/README.md#first-run-on-unseen-wording). Real-world accuracy remains unmeasured.

```sh
npm run verify
```

This runs the tests, rules evaluator and build, then checks the built app on a temporary loopback server in disposable Chrome profiles. It requires Google Chrome. External model requests are disabled in this suite. For a separate live rehearsal, start `npm run demo`, then run `npm run test:demo` in another terminal. It checks the free model ID, uses two hosted requests for a fictional revision and confirms the corrected reply survives a reload. It never signs into Gmail.

With the demo running on port 5198 and Google Chrome installed, run `npm run test:browser`. With Ollama selected on the running server, use `LIVE=1 npm run test:browser` to include local inference on the synthetic import. The hosted path uses simulated responses in the browser tests. The browser tests use temporary profiles and include the Gmail setup preview. The add-on tests execute the generated script with simulated Gmail and CardService events. They exercise workspace isolation, private notes, timed reminders, offer history, batch imports, reply threading and offline fallback. Screenshots are saved under /tmp. Tests cover campaign separation, changes of budget, scope uncertainty, draft preservation, high-risk messages, synthetic EML, simulated Gmail, and mobile navigation.

The development batch command accepts an optional JSON array of pitches in [the local format](src/data.ts) and an optional `--ai` flag for extraction with the configured provider. Creator numbers index the fictional roster. It rejects missing or duplicate IDs. The [synthetic dataset and evaluation report](dataset/README.md) include 15 creator profiles, 22 demo messages and 24 separately labeled development pitches. Run `npm run evaluate` for the rules check or `npm run evaluate -- --live --quick` for five pitches with the configured model. Hosted runs consume free request quota. These are project-defined formats and measurements. The public [OVO brief](https://ovo-hack-48.devpost.com/) mentions an Arena export but the organizer format has not been verified.

## Scope and credits

This prototype prices a single Instagram Reel in USD. A lone dollar sign, “dollars” or “bucks” defaults to USD when no other currency is detected. The deal brief flags this assumption. Slash dates use US month/day order. Ambiguous prices, additional deliverables and unclear rights can trigger review. The rules can still miss unfamiliar wording, so verify the original before using any draft.

Campaign grouping uses normalized brand, launch, product or shared brief, and date. It may miss paraphrases or different posting days. The sample conflict check reads a category and end date from the creator’s commitment. The vocabulary covers skincare, footwear, fitness and beverages. An unknown commitment or a missing year can require a manual check. Broader calendar sync, legal review, live push ingestion, shared multi-manager editing and production access controls remain future work.

Codex assisted with design, implementation, testing and documentation. Ollama served Gemma 3 for extraction and draft rewriting. The [fictional portraits](ART.md) were generated with ImageGen. Campaign covers and marks are original SVG illustrations. The palette and typography reference [OVO Talent](https://ovotalent.com/). Local fonts are Inter, Bodoni Moda and DM Mono through Fontsource. React, Vite, Lucide, PostalMime, Zod, TypeScript and Playwright provide the UI and tooling. The project is a hackathon prototype.
