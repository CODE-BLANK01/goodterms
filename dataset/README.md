# Good Terms synthetic dataset

All people, organizations, rates, commitments and messages are fictional. The examples were written for the hackathon with Codex assistance. No private mail, mailbox credentials or contact lists were used. The labels were specified as expected behaviors separately from the analysis code.

| File | Records | Purpose |
| --- | ---: | --- |
| [creators.json](creators.json) | 15 | Roster for both splits. Each creator has a zero-based ID and a USD rate for one Reel, permitted days of organic usage, gifting policy, affiliate policy and optional commitment. |
| [demo.json](demo.json) | 22 | Inbox demo, including 15 related Solra offers. Deliberate near-duplicates test cross-roster handling. |
| [pitches.json](pitches.json) | 24 | Separate development examples covering 13 fictional brands, fee negotiations, requests for advertising rights, missing terms, gifting, affiliate, unknown, unsolicited and suspicious pitches. |
| [labels.json](labels.json) | 24 | Expected category, action, and selected numeric amounts and exact source excerpts. Indexed by pitch ID. |

## Dashboard

The [evaluation page](http://127.0.0.1:5198/#evaluation) runs these 24 pitches plus [eight offer revisions and eight draft checks](../src/evaluation.ts). The latter use the fictional Maya scenario to test changes in advertising or production scope and pairs such as “includes paid usage” versus “excludes paid usage.” The six-case sample draws two from each group. Only synthetic case inputs reach the model. The dashboard keeps expected outcomes separate from prediction.

Compare final decisions to the initial model suggestions with care. Extraction sees the current pitch and previous offer before applying the creator’s terms. A model draft review receives policy wording as a reference. The comparison shows where the two stages disagree. It cannot isolate model quality from differing inputs. A case passes when the decision and all additional labeled fields match. Dashboard latency measures elapsed time per completed case, including any model calls. The P95 value uses the nearest rank. JSON reports include results and errors, so the completed count can be checked against the planned count.

## Run from the project root

~~~sh
npm run evaluate
npm run evaluate -- --live --quick
npm run --silent evaluate -- --live --json > local-results.json
~~~

The first command uses deterministic checks. The second uses the configured model for extraction and, for permitted replies, rewriting on the first five pitches. The third runs all 24 and writes a local report. The two live commands use free request quota if OpenRouter is configured. Set `AI_PROVIDER=ollama` for local inference. It can take several minutes. The evaluator passes only the subject and body to the extraction model. Scenario descriptions and expected labels stay out of model inputs. A failed request is counted as a miss. A failed rewrite retains the template and is marked in the report.

The numeric amount is the quoted figure in the email, including shared or ambiguous offers. Only comparable, single-creator USD offers qualify for a counter. The evaluator measures exact matches on 14 labeled amounts and 52 selected source phrases across 13 pitches. Unlabeled fields are excluded. The reply gate checks whether to prepare text or withhold it. It cannot measure writing quality.

## Free Nemotron dashboard run

A [live six-case run](../docs/nemotron.png) with `nvidia/nemotron-3.5-super-vl:free` took up to 4.4 seconds per case at P95 with zero template fallbacks. Three initial decisions matched the labels. The application corrected three others. It countered a below-rate offer, treated explicitly excluded advertising as excluded, and held a draft granting paid usage. All six final decisions and labeled fields matched. This is one development run on synthetic cases. Live results and response times can vary.

## Earlier six-case Ollama run

A local Gemma 3 4B run initially passed two of six cases. It double-counted a boost request as both an ad clause and an uncertainty, treated an ordinary organic-use window as a risk, and cited the brand’s email in two draft reviews. We removed overlapping warnings and restricted the reviewer's evidence to sentences in the edited draft. A price warning with no clear pricing evidence stays visible as an advisory.

After these changes, a [repeat run](../docs/evaluation.png) passed all six cases with zero template fallbacks. P95 latency was 34.1 seconds. The model's initial suggestions matched just one label. The policy changed the other five. The model had no creator terms during pitch extraction. The same six cases guided the changes, so this is a regression check. A blind evaluation would require a fresh set of cases.

| Case | Initial model suggestion | Final action |
| --- | --- | --- |
| Below-rate offer | Clarify | Counter |
| Processing fee | Clarify | Blocked |
| Boost from creator account | Clarify | Review rights |
| Paid use explicitly excluded | Clarify | Interested |
| Draft includes paid usage | Hold draft | Hold draft |
| Draft excludes paid usage | Hold draft | Allow draft |

## Earlier 24-case CLI results

The initial rules run chose the wrong action once and matched 51 of 52 source phrases. In gt-024, “post one Instagram Reel” was read as a generic post. Prioritizing explicitly counted formats corrected the regression. The rerun matched 24/24 categories, actions and reply gates, 14/14 labeled amounts and 52/52 annotated phrases. These cases were used to develop the policy. They cannot estimate accuracy on independent traffic.

One sequential live check of the first five synthetic pitches used Gemma 3 4B through Ollama plus the app’s rules. All five categories, actions and reply gates matched. Both labeled numeric amounts matched. Four replies passed the rewrite checks, and the suspicious pitch produced no draft. The times include model inference, policy checks and rewriting where applicable. They exclude inbox delivery, queueing and human review.

| Pitch | Expected and observed action | Wall time |
| --- | --- | ---: |
| gt-001 | Counter | 26.272 s |
| gt-002 | Review rights | 16.057 s |
| gt-003 | Interested | 13.180 s |
| gt-004 | Blocked | 6.772 s |
| gt-005 | Decline | 14.469 s |

The median across all five decisions was 14.469 seconds. The slowest finished in 26.272 seconds. Hardware, network and model choices affect timing. These are local development results. No organizer score or external benchmark is implied.
