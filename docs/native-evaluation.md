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

Concise native Interview Prep workflow: state the **role** and **company** (for example, “Customer Success Engineer at Tasklet”), request a short list of public sources, ask why each source matters, and approve one review. In Interview Prep, ask one question grounded in the saved sources, answer independently, then request feedback and save only after reviewing the evidence and self-check. Finish in a fresh chat by reopening the workspace and asking for the saved answer plus two grounded interviewer questions. The company and role should remain explicit in the brief; questions should cite a saved source or identify an evidence gap.

Targeted gaps to close in native testing:

- **Tasklet:** the local harness uses a synthetic “Interview prep check” and does not prove that native discovery finds authoritative Tasklet product, permissions, and cost sources, or that the company/role survive a fresh ChatGPT chat.
- **Robocurve:** the seeded Robocurve workspace starts empty; the local checks prove the public job import and linked-source mechanics, but not a native Robocurve interview run with role-specific questions grounded in the job posting and RoboHarm evidence.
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

## Evidence to submit

Use the executed interview workflow for the one-minute recording. Show one natural-language request, one shortlist decision, one useful native interaction and a fresh-chat readback. Map those to user value, plugin use, technical execution and originality. For the extension specialty, include a visibly useful panel or composer interaction. For MCP Spec, show the selected tool and a safe cancellation or retry. Only claim the Dot specialty after a native Dot run. Attach the team roster and verified chat IDs to the event form. See the [submission runbook](submission-runbook.md) for the separate Platform draft and final form checks.
