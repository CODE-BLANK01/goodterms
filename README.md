# Good Terms

**Every deal starts on good terms.**

A creator-roster inbox for [OVO Hack 48](https://ovo-hack-48.devpost.com/), **Reply in 5 Minutes**. One brand pitches 15 creators. The manager can spot a single perpetual paid-rights clause, check the original wording, compare rates, and review each proposed reply.

![Good Terms inbox with Maya's counteroffer and a campaign exception](docs/inbox.png)

## Run the demo

Use Node 22.18+ or Node 24+ with npm. Tested on Node 25.6.1 and Chrome. From the project root run

```sh
npm ci
npm run demo
```

Open [the inbox](http://127.0.0.1:5198). No account or API key is required. The seeded inbox replays local model results for 22 fictional pitches. Profile changes and policy checks run in the browser. Nothing sends mail. Use only synthetic examples with this demo.

1. Open Maya’s Solra pitch. Select **Why?** to see why a $2,000 offer gets a $3,500 counter. Click a deal term to highlight the underlying evidence.
2. Select **1 usage exception**. Expand **$4,100 below approved rates** to see four individual gaps, then select **Only exceptions**. The total represents potential negotiation value, with no assumption of recovered revenue. Inspect Cleo’s paid rights request and Theo’s conflict. On a narrow screen use **Compare offers** below the subject.
3. Return to Maya. Edit the draft and use **Save & next**. Find it in **Saved**. Try **Update offer** → **Match Maya’s rate**. Turn off **Use local AI** for immediate offline analysis. Compare the revised suggestion with your edit. The other creators’ terms stay unchanged. Reopen the comparison to see the pricing gap fall to $2,600.
4. Select **New pitch** and load the example or import [the sample message](samples/meridian.eml). A manual pitch requires the sender, brand, creator, subject and text. Check the recipient before analyzing. The message menu exports an unsent draft file. Imported test mail includes reply headers. Mail clients differ in how they display unsent files.
5. Choose the avatar → **Reset inbox** to restore the original scenario. Reset clears browser changes and leaves external drafts alone. Use `/` to search and `J` or `K` to move through mail.

![Campaign comparison with usage and conflict exceptions](docs/campaign.png)

## Creator roster

Search by specialty, name or niche. Try “boxing” for Jordan or “concert makeup” for Nina. Select a creator to see their short bio and edit their terms. The portraits and bios are fictional. They do not change pricing or deal decisions.

![Good Terms roster with 15 individual portraits](docs/roster.png)

## Live model

Run Ollama locally with `gemma3:4b` installed. The server uses the loopback endpoint on port 11434. To use another installed model with structured output support, launch with `OLLAMA_MODEL=model-name npm run demo`. No model weights are included. The Vite development and preview servers provide the model route. A static build on its own supports replay and local rules.

- **New pitch** and **Update offer** use live extraction when the checkbox is selected. The model returns structured terms and a category. Code verifies excerpts against the source, checks risk, applies the selected creator’s policies, and produces a draft. The second model pass rewrites only the permitted draft. If that pass fails validation, the original template remains. The **Why?** section distinguishes replay, rules and live analysis.
- **Refine** needs the local model. It offers a comparison before replacing any text. Validation compares amounts and selected commercial terms, and rejects several commitment phrases. It cannot guarantee semantic equivalence. Read the draft before using it.
- The seeded replay comes from `npm run cache`. This runs the local model and replaces `src/cache.json`. Review the changed results and rerun tests before recording. A changed creator rate can invalidate a cached draft.
- The browser stores synthetic messages and edits in local storage on the current origin. This demo has no authentication or shared database. Run it on loopback only. Do not put private mail or credentials in the app.

## Optional Gmail test account

Gmail is optional. The automated tests use simulated Gmail responses. Live OAuth and mailbox behavior require a Google project and a dedicated synthetic test mailbox.

1. Enable Gmail API for a test project, configure the OAuth consent screen with the dedicated test user, and create a web OAuth client. Add `http://127.0.0.1:5198` as an authorized JavaScript origin. Use [Google’s browser token flow](https://developers.google.com/identity/oauth2/web/guides/use-token-model).
2. Put the public client ID in `.env.local` as `VITE_GOOGLE_CLIENT_ID=...` and restart. Never put a client secret in client code.
3. In the test mailbox label a synthetic incoming pitch `GoodTermsDemo`. Use the subject `[Good Terms] Solra | Sam Parker | Maya Chen | January launch partnership`. Substitute the fictional brand, contact, exact roster name and subject as desired.
4. Choose **New pitch** → **Gmail** → **Connect test account**. Pick a labeled message and analyze it. Review the text before pressing **Create draft in Gmail**. The ordinary **Save & next** action only saves locally.
5. The connector requests `gmail.readonly` and `gmail.compose`, which cover the mailbox and include permission to send. It only requests up to ten matching messages, checks the selected thread for changes and existing drafts, then calls [draft creation](https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.drafts/create) with the [original thread headers](https://developers.google.com/workspace/gmail/api/guides/threads). There is no send action. After handoff, continue in Gmail. Verify the draft in Gmail before retrying a failed write. Concurrent changes can still race the final request.
6. Tokens stay in page memory. Disconnect clears the local token. Revoking Google access is separate. A local reset clears imported messages. Test content must be synthetic even when using a test account.

## Verification

```sh
npm test
npm run build
npm run --silent batch
```

With the demo running on port 5198 and Google Chrome installed, run `npm run test:browser`. Use `LIVE=1 npm run test:browser` to include the local model on the synthetic import. The browser test uses a temporary profile. Screenshots are saved under /tmp. Tests cover campaign separation, changes of budget, scope uncertainty, draft preservation, high-risk messages, synthetic EML, simulated Gmail, and mobile navigation.

The development batch command accepts an optional JSON array of pitches in [the local format](src/data.ts) and an optional `--ai` flag for local model extraction. Creator numbers index the fictional roster. It rejects missing or duplicate IDs. The [synthetic dataset and evaluation report](dataset/README.md) include 15 creator profiles, 22 demo messages and 24 separately labeled development pitches. Run `npm run evaluate` for the rules check or `npm run evaluate -- --live --quick` for five fresh local model calls. These are project-defined formats and measurements. The public [OVO brief](https://ovo-hack-48.devpost.com/) mentions an Arena export but the organizer format has not been verified.

## Scope and credits

This prototype prices a single Instagram Reel in USD. Other scopes generally trigger questions. Campaign grouping uses normalized brand, launch, product or shared brief, and date. It may miss paraphrases or different posting days. The sample conflict check represents one skincare commitment. Broader calendar sync, legal review, live push ingestion, shared multi-manager editing and production access controls remain future work.

Codex assisted with design, implementation, testing and documentation. Ollama served Gemma 3 for extraction and draft rewriting. The [fictional portraits](ART.md) were generated with ImageGen. Campaign covers and marks are original SVG illustrations. The palette and typography reference [OVO Talent](https://ovotalent.com/). Local fonts are Inter, Bodoni Moda and DM Mono through Fontsource. React, Vite, Lucide, PostalMime, Zod, TypeScript and Playwright provide the UI and tooling. The project is a hackathon prototype.
