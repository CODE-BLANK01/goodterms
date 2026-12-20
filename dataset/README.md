# Good Terms synthetic dataset

All people, organizations, rates, commitments and messages are fictional. The examples were written for the hackathon with Codex assistance. No private mail, mailbox credentials or contact lists were used. The labels were specified as expected behaviors separately from the analysis code.

| File | Records | Purpose |
| --- | ---: | --- |
| [creators.json](creators.json) | 15 | Roster for both splits. Each creator has a zero-based ID and a USD rate for one Reel, permitted days of organic usage, gifting policy, affiliate policy and optional commitment. |
| [demo.json](demo.json) | 22 | Inbox demo, including 15 related Solra offers. Deliberate near-duplicates test cross-roster handling. |
| [pitches.json](pitches.json) | 24 | Separate development examples covering 13 fictional brands, fee negotiations, requests for advertising rights, missing terms, gifting, affiliate, unknown, unsolicited and suspicious pitches. |
| [labels.json](labels.json) | 24 | Expected category, action, and selected numeric amounts and exact source excerpts. Indexed by pitch ID. |

## Run from the project root

~~~sh
npm run evaluate
npm run evaluate -- --live --quick
npm run --silent evaluate -- --live --json > local-results.json
~~~

The first command uses deterministic checks. The second uses live Ollama extraction and, for permitted replies, rewriting on the first five pitches. The third runs all 24 with Ollama and writes a local report. It can take several minutes. The evaluator passes only the subject and body to the extraction model. Scenario descriptions and expected labels stay out of model inputs. A failed request is counted as a miss. A failed rewrite retains the template and is marked in the report.

The numeric amount is the quoted figure in the email, including shared or ambiguous offers. Only comparable, single-creator USD offers qualify for a counter. The evaluator measures exact matches on 14 labeled amounts and 52 selected source phrases across 13 pitches. Unlabeled fields are excluded. The reply gate checks whether to prepare text or withhold it. It cannot measure writing quality.

## Local results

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
