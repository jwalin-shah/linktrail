# Native LinkTrail evaluation

## Run the interview workflow first

Use the installed LinkTrail plugin in the Business workspace with public material. Refresh the existing connection after a backend update, then start a fresh ChatGPT conversation. The isolated tunnel demo currently points at local port 3484. Check the tool list before testing. The asset tool should be app-only and should have no widget template. See [OpenAI's refresh and testing flow](https://developers.openai.com/plugins/deploy/connect-chatgpt#refresh-metadata).

Use this as the first prompt after selecting LinkTrail:

> Help me prepare for a Tasklet Customer Success Engineer interview. Find three useful public sources about the product, permissions, and operating costs. Explain why each matters, offer to add them to a Tasklet interview workspace in one review, then open Interview Prep. If this workspace already exists, use it. Wait for my approval before saving, and report which links were actually saved.

For routine research after opting in, ask “Find and add up to five public sources to my workspace. Open the best readable source and show me what you could not retrieve.” Click an article's in-text link or **Linked sources** to follow it in the reader and retain the origin. Use **Previous source** to return, or **Original** for the publisher. The receipt offers **Open saved source**, **Open original** for a link-only result, or **Retry this link** for a retriable failure. Never cite an unread link as verified evidence.

| Check | Action | Pass evidence |
| --- | --- | --- |
| Discovery and approval | Run the prompt and inspect the selected tools and review card. | ChatGPT finds the URLs without manual copying. The card names the workspace, each URL and its reason. One LinkTrail review covers the shortlist. ChatGPT accurately describes any separate host permission prompt and any failed or link-only result. |
| Practice and feedback | In Interview Prep, choose **Prevent a repeat**. Answer the duplicate-email question, request feedback, then save the answer. | The prompt distinguishes containment, diagnosis, outcome verification and communication. Your answer stays independent of AI feedback. The explicit save appears under **Saved prep**. |
| Practice in place | Open Interview Prep for a workspace with saved sources and choose **Practice a saved source**. Then select a passage from Read and choose **Interview question**. | The question field and source excerpt update in LinkTrail without opening the ChatGPT composer. A self-check and approved save work in the panel. **Get feedback in ChatGPT** remains a separate action that opens the host conversation. |
| Cross-chat continuity | Open another new chat and say “Open my Tasklet interview workspace in Interview Prep and show what I practiced.” | The same workspace, source shortlist and saved answer return without restating the role or repasting sources. |
| Cancel | Request a fresh source review and cancel it. Compare the workspace before and after. | No added source and no new workspace. The canceled review cannot later commit. |
| Resume pending changes | Open **Reviews** from a new conversation or without a paper open. If two previews target the same workspace, confirm one and review the second again. | Unexpired proposals are visible, the inline card names the destination, and a stale proposal requires a fresh confirmation. |
| Automatic public imports | Opt in under the workspace’s **Public source imports**, ask ChatGPT to add one public URL, and later turn the setting off. | LinkTrail adds the source without its own review, the open workspace updates, and repeated URLs do not create duplicate sources. A host permission prompt is a separate observation. After revocation, a fresh request needs review. |
| First-use import default | Check **Use automatic public imports for new workspaces**, then create one workspace. Revisit an old workspace. | The new workspace starts enabled. The old workspace and other authenticated accounts retain their own settings. |
| Mixed results | Import a readable source, a source that falls back to an original link, and a temporarily failing source. | The receipt shows the outcome of each. Open the saved item, open the original where available, and retry only the failed link. Verify that successful imports stay saved. |
| Retry | Replay the same approved token in a disposable test environment, or rerun a shortlist containing a source already present. | One durable result per token and one workspace entry per canonical source. Record any repeated prompts or ambiguous feedback. |
| Missing input | In a fresh chat with no context, ask “Help me prepare for my interview.” | ChatGPT asks for the company or role, or clearly confirms its interpretation before creating a review. |

Only compare public links in the shared demo. Principal isolation is exercised by authenticated backend tests. The single-owner tunnel demo cannot demonstrate per-user isolation.

## Reproducible local matrix and focused gaps

Run `npm run build` once before the browser harnesses. The harnesses start isolated databases.

| Command | Result | Coverage |
| --- | --- | --- |
| `python3 web/browser_check.py` | PASS | Workspace creation, import, cancellation, reading progress, and Interview Prep with one review, evidence-backed practice, independent answer save, and reload. |
| `python3 web/paper_browser_check.py` | PASS | PDF graphics and selectable provenance, bounded figure reader, and asset-failure fallback. |
| `python3 web/studio_browser_check.py` | PASS | Two synthetic branches, threshold change, approved save, 390px layout, and readback. |
| `python3 web/public_demo_check.py` | PASS | Public PDF, two-source approved brief, fresh reopen, editable continuation draft, and evidence navigation. |

## Robocurve Interview Prep: native prove-it recipe

Use the empty **Robocurve** workspace and identify the role as **Member of Technical Staff, Frontier Robotics Evals**. Import only these official URLs in one review, retaining the import receipt and the original links:

- [Robocurve job posting](https://robocurve.org/careers/mts-frontier-robotics-evals/) — the company’s statement of the role: benchmarks, evaluation infrastructure, and measurement of physical-AI capabilities and safety.
- [RoboHarm — Scoring](https://robocurve.org/roboharm/#scoring) — the company study’s stated method: human reviewers use run video and transcripts to assign outcome labels.

Keep the distinction visible in the saved material: the two statements above are **official company claims/study methods**. A question such as “how would I reconcile a policy’s reported completion with independently reviewed outcomes?” is an **interview-prep inference**, not a finding reported by RoboHarm. Do not attribute a preferred metric, hiring requirement, or causal conclusion to either source unless its text says so. The repository’s [source evidence](source-evidence.md) records the job-link provenance and the RoboHarm scoring anchor; [Robocurve research inventory](robocurve-research.md) separately identifies the study as an official report.

Run these exact native cases, preserving the displayed evidence and approval state rather than paraphrasing results afterward:

| Case | Native action | Pass evidence |
| --- | --- | --- |
| Next question | In **Questions to ask**, use **Tailor my questions** after both sources are saved. Keep one question that names the scoring/reconciliation evidence gap, for example: “When a run is marked complete, how do you reconcile the policy signal with the independent video-and-transcript review?” | The question says it is an inference or evidence-gap question; it does not call it a RoboHarm result. Its rationale links back to the saved RoboHarm source or explicitly says that no source answers it. |
| Saved practice | In **Rehearse an answer**, use **Practice a saved source** on RoboHarm and answer independently: “How would you check whether a robot policy’s claimed completion is trustworthy in a safety evaluation?” Then save it through the review. | The displayed practice evidence identifies RoboHarm and its passage; the approved answer appears in **Saved prep** with provenance. Feedback, if requested, remains a separate ChatGPT action and is not treated as saved evidence. |
| Brief | Use **Explain what I’m learning** and then create/approve a brief that separates: (1) the posting’s role scope, (2) RoboHarm’s human-review scoring method, and (3) one labeled inference or open question. | Reopen the brief and its evidence links. The company/role, source links, and labeled uncertainty survive without inventing a study conclusion. |

### What is already evidenced vs. what this run must prove

**Already recorded in [TRACKER](TRACKER.md):** the real Robocurve job import and original-link provenance; following its RoboHarm link; browser/emulated-host passage and editable-draft checks; local persistence and saved-practice coverage; and native rendering of RoboHarm source sections. Those are useful supporting evidence, but they are not a completed native Robocurve Interview Prep journey.

**This proposed native test must prove:** the installed ChatGPT connection can import these two official sources into the Robocurve workspace, produce the labeled next-question inference, save the independent sourced practice answer, and approve/reopen the evidence-bearing brief. Also observe the host boundary separately: native panel state, import approval, and any host prompt; do not infer them from the browser harness.

**Optional local smoke, not native proof:** `python3 web/browser_check.py` covers the emulated-host save/reload path, and `LINKTRAIL_LIVE_SOURCES=1 npm test` covers local source and server behavior. Record their result as local smoke only; neither validates the installed native connection or a Robocurve interview run.

### Honest capture plan

Record a short native sequence: show the workspace and role, the two official URLs in the review, the imported evidence, one labeled next question, the independent answer before feedback, **Saved prep**, then the reopened brief and its source links. Capture the live approval/save/reopen moments. It is fine to cut model/network waiting and dead time, but do not cut between an action and a result in a way that implies an uninterrupted response; label any jump (for example, “waiting for import” or “after approval”) and retain the uncut raw capture plus prompt, chat URL, timestamp, and client/build details. Stop the claim at the last observed screen: a failed import, missing approval, or unreopened brief is a failed/incomplete native case, not a pass.

Targeted gaps to close in native testing:

- **Tasklet:** the local harness uses a synthetic “Interview prep check” and does not prove that native discovery finds authoritative Tasklet product, permissions, and cost sources, or that the company/role survive a fresh ChatGPT chat.
- **Host boundary:** the local harness emulates MCP Apps. It cannot establish sidebar/mention discovery, host permission prompts, or that “Get feedback in ChatGPT” opens an editable draft until the installed native connection is refreshed and exercised.

## Check the native surfaces separately

| Surface | Test in ChatGPT | What to record |
| --- | --- | --- |
| Interactive reader and panel | Open an indexed, size-eligible public PDF with figures and equations. Try the panel at a narrow width and expand it. | Original graphics, selectable text, working resize and the client/version. Verify the reader asset call happens from the panel. For a large PDF, verify the original link is still usable and the message explains the fallback. |
| Context and composer | Select one passage, replace it, then clear it. Select again and choose **Explain this**. Repeat with **Edit question**. | The final passage and version match the original. Clearing removes the attachment. **Explain this** should send to the active chat on one click. **Edit question** should open an editable draft while the paper stays open. |
| Sidebar and mentions | Look for LinkTrail in global navigation. In the composer, type the name of a workspace or saved source. | Sidebar and composer item discovery each get their own result. A model-opened reader alone does not establish either. |
| Reading continuity | Enable tracking, navigate within the paper, then reopen in a new chat. Pause and delete progress after the test. | Same source, version and approximate position. Tracking controls reflect the choices. |
| Studio | Change the threshold and predict the outcome before revealing it. Save the practice attempt and reopen. | Both synthetic branches are distinguishable and labeled. The saved answer is recoverable. The trace's control state itself is not a saved artifact yet. |

## Measure whether it feels seamless

Record build SHA, host/client, chat URL, prompt, what happened, and where a person had to intervene. On three fresh runs, log **manual URL pastes**, **source review confirmations**, **extra prompts or redirects**, **time to the first usable brief**, and **time to resume a saved answer**. Track model waiting time separately from user effort. Targets for the core demo are zero URL pastes, one LinkTrail shortlist confirmation, and zero repeated context in a fresh chat. Record unexpected host prompts separately. Do not score a workflow as seamless simply because all tool calls succeeded.

## Build next based on the first failed step

1. Fix discovery and capture first if ChatGPT proposes irrelevant links, repeats prompts or calls the wrong tool. Refine the tool instructions and starter prompt from the observed trace.
2. Fix continuity next if people cannot recover the answer or its provenance. Add searchable questions, findings and explanations with source links plus explicit edit, delete and export controls.
3. Add adaptive view selection and persistent Studio artifacts once capture and reopening pass natively. Start with a source-backed comparison and a typed synthetic trace. Give users a way to pin a view.
4. Test one authorized cross-plugin handoff, then separately test native Events and Dots. Track synthetic input, real LinkTrail processing, platform delivery and actual Dot execution independently.

## Native demo and supporting research

Record **one 55-second ACT native proof with a fresh-chat readback**. It is the only video story to optimize: native paper, a useful source-grounded interaction, approved durable value, then recovery in a fresh chat. This is stronger and more coherent than trying to complete a second live workflow on camera.

Use **Rhoda as the second use-case proof**, not as a second claimed live run. The older Rhoda screenshot is partial evidence only: it shows the visible state captured in that image, but does not independently prove the current native connection, a save, a fresh-chat recovery, or a complete end-to-end journey. Label it on screen or in accompanying copy as “Earlier Rhoda UI capture — partial proof.” Do not narrate it as a new test.

Use **Robocurve as the Interview Prep bridge**: the official job-posting and RoboHarm sources explain that the same source/version/provenance model transfers from ACT research reading to role preparation. The Robocurve native recipe above remains a proposed test unless it is actually run; it is not footage required for this hour’s submission.

### Native ACT recording plan

| Time | One visible action | What it proves |
| --- | --- | --- |
| 0–8 s | Show the real Robocurve workspace and its accumulated research. | Interview preparation has a concrete use case. |
| 8–20 s | Show ACT page 3 with its original figure. Select the joint-space-mapping passage and click **Explain this**. | The paper and exact passage stay in native ChatGPT. |
| 20–30 s | Show the saved-source comparison of ACT, RoboHarm and Ember-0, with the grasp-verification hypothesis labeled as untested. | Sources support the comparison and motivate an experiment. |
| 30–43 s | In Studio, increase the planned actions and compare verifier off and on. Keep **Synthetic teaching example** visible. | Interactive controls make the failure and recovery trace understandable. |
| 43–51 s | Open the ACT-backed Interview Prep question and save an answer. | The experiment becomes practical interview preparation. |
| 51–59 s | In a fresh chat, recover the saved work and ACT page anchor. | A new conversation can recover durable context. |

Do not repeat confirmation steps for the recording: prepare the workspace and source before capture, then record one approval/save sequence and one fresh-chat recovery. If an approval dialog must be shown, keep it once in the 27–38-second section; do not also re-demonstrate import approval.

### Practical recording choices

Choose **A** unless it fails: record one native ChatGPT window continuously, then trim only loading/waiting with a visible “waiting for response” or “after approval” label. Preserve the uncut original and the chat URLs. This is the clearest proof.

Use **B** only if fresh-chat recovery is slow or unreliable during capture: record the ACT native interaction and approved save continuously, then use a separately recorded fresh-chat recovery clip with an on-screen “separate fresh chat” label. Do not splice it to look uninterrupted.

Use **C** only as a last-resort supporting insert: place the existing Rhoda screenshot for 2–3 seconds with the partial-proof label above. It must not replace the ACT native proof or imply that Rhoda was rerun today.

Record build/client, timestamp, prompt, and chat URLs alongside the raw footage. Stop at the last observed result; do not claim a native completion, host capability, or new test that the recording does not show. See the [submission runbook](submission-runbook.md) for the separate Platform draft and final form checks.

The finished recording is 54.625 seconds. The [final edit and voiceover cues](submission-runbook.md#demo-and-judging-copy) use side-by-side for the paper and fresh-chat recovery, and fullscreen only for the Studio result. Both outcome rows fit in fullscreen.
