# XDOF continuity demo

Use a fresh ChatGPT conversation with a prepared public-source workspace. Keep the original XDOF study guide in its private chat unless its owner selects material to reuse. LinkTrail can save an explicit synthesis from the current conversation or from context the user supplies. The brief does not fetch old chat transcripts.

## What to reconstruct from XDOF

| Keep | Example |
| --- | --- |
| Objective | Learn how to evaluate real-world robotics policies and prepare to explain the tradeoffs. |
| Two source anchors | [Ember-0](https://www.xdof.ai/blog/evaluating-llms) on reported completion versus observed outcomes, and [RoboHarm scoring](https://robocurve.org/roboharm/#scoring) on human review of run evidence. |
| Conversation synthesis | Observable outcomes and policy self-report answer different questions. A separate check helps measure the difference. Keep the inference distinct from the findings of either benchmark. |
| Open question | How would a blinded evaluation measure false completion while controlling for difficulty and extra action budget? |
| Practice and next experiment | Compare self-report, independent verification, and verification with one bounded retry. Use Studio to illustrate the idea and record a practice response. Treat the trace as synthetic. |

See [the recovered research chats](THREAD-IDS.md#recovered-research-inputs) and [source notes](source-evidence.md) for the study guide, robotics experiments, and the exact evidence to use. A summary may include an original chat URL that the user supplies. That URL is a reference to reopen under the original access permissions.

## Native acceptance and recording

First rehearse cold-start creation once off-camera. Approve an import shortlist, then open the original evidence. For the recording, keep public sources ready and make the first conversation brief live. Use a separate conversation for the reopening check. These are targets until observed in ChatGPT.

### Public PDF to show on screen

Use the version-pinned [robotics demonstrations paper](https://arxiv.org/pdf/1709.10089v2). Page 2 has a sequence of original block-stacking images and page 3 has equations. It indexed at 8 pages and about 2.24 MB within the current reader bounds. Use it to prove page fidelity. Use Ember-0 and RoboHarm as the evidence for the evaluation brief.

Run `npm run build` and `python3 web/public_demo_check.py` for the reproducible local rehearsal. It uses a fresh database and real public sources to validate original figure pixels and the text layer, a two-anchor brief, explicit approval, a fresh reopen, an editable continuation draft, and versioned evidence navigation. The test host emulates ChatGPT. Repeat these steps in ChatGPT before recording or claiming native proof.

| Time | Show | Evidence |
| --- | --- | --- |
| 0–10 s | Fresh ChatGPT conversation, open the XDOF objective and retrieve the two sources. | Tools and workspace work in the host. |
| 10–25 s | Ask “What did we learn about reported versus verified completion? Give me one question to investigate next, and prepare a brief with the source passages.” | The comparison is grounded in exact evidence and distinguishes a proposed experiment from a measured result. |
| 25–40 s | Review and confirm the brief in LinkTrail. | The user sees what will be stored and confirms once. |
| 40–60 s | In a fresh conversation, ask “Open my XDOF conversation briefs.” Show the saved evidence and next question. Use **Continue in ChatGPT** if time permits. | The brief and clickable provenance reappear without pasting the old chat. |

Choose either the brief or Studio as the centerpiece of the one-minute recording. Keep the other path, full cold start, PDF sandbox, composer context, cancellation and retry in the [native checklist](native-evaluation.md). Verify the original source version opens from an evidence link, the continuation draft contains only the approved summary and next question, and cancellation leaves no new brief. Save the actual conversation ID and distinguish the native result from the browser harness.
