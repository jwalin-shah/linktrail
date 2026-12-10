# LinkTrail project tracker

Longer-term product direction and proposed acceptance tests: [Knowledge architecture](knowledge-architecture.md).

[Live evaluation workflow](live-evaluation.md) records the current source, approval, Studio and fresh-readback checks.

[Native evaluation checklist](native-evaluation.md) includes the copy-ready Tasklet prompt, pass conditions, friction measurements and rubric evidence.

[XDOF continuity demo](xdof-demo.md) lays out the evidence, conversation brief and fresh-chat readback for a one-minute recording.

[Plugin surfaces](plugin-surfaces.md) records the 22-tool inventory, tunnel versus hosted submission, and Events/Dot acceptance gates.

## Native QA run on December 10

- **Connection and first use.** In Brave, the custom LinkTrail plugin reported **Tools refreshed**. Opened the live reader through the private ChatGPT connection, created the empty **LinkTrail QA — Public robotics papers** workspace, and enabled automatic imports there. A natural-language request found three public sources with zero manual URL pastes and zero LinkTrail import reviews. Live MCP readback showed ACT and Ember-0 as retrieved and Diffusion Policy as link-only in that run. The `-32001` error did not recur in these steps. A direct local call for a nonexistent tool returned `-32602`. The earlier failing tool and host state remain unknown.
- **Original PDF.** The old reader fell back to extracted text for ACT. After switching to four concurrent chunks and refreshing the connection, the native app loaded the 5,353,485-byte, 18-page paper. Navigated from page 1 to page 3 and saw the original ALOHA Fig. 3 diagram, photo, caption and accessibility text layer. Brave automation timed out during a later page test. Exact passage selection, contextual drafts and restored reading position remain separate native checks.
- **Studio and practice.** In ChatGPT, reached the decision, chose check and retry, revealed the synthetic result, approved its save in the QA workspace, and read the same attempt under **Saved prep**. The sidebar initially covered narrow-panel controls. The browser regression covers wide-to-narrow transitions. Studio gives the trace more space at wide widths. Cross-chat recovery still requires separate verification.
- **Publisher fallback and duplicate views.** A live local test retrieved Diffusion Policy v5 as publisher HTML with figure provenance and retained the original PDF URL. ACT imports now use the publisher's title when the PDF lacks one. Native fallback retest is pending. ChatGPT mounted a second widget when the companion model invoked an app-rendering tool. The tool now guides data-only follow-ups through the existing workspace, and explicit Studio routing takes priority over a simultaneous source ID. Host deduplication is unverified.
- **Explanation.** After refreshing the connection again, selected the joint-space-mapping text on native ACT page 3 and clicked **Explain this**. ChatGPT sent and answered the question without a second Send click. The reader stayed on page 3 while the answer appeared in the ChatGPT companion conversation. **Edit question** preserves a separate draft action, exercised in the browser harness. The old private-reader-widget warning disappeared from settings after refresh.
- **One learning journey.** In native ChatGPT, opened the ACT PDF, followed **Try action chunking in Studio**, and changed planned actions from three to five. Verified zero uncorrected actions with the default verifier and five with verification off. **Practice this in an interview** opened the same workspace's Interview Prep with the source-linked ACT page and **Saved prep**. The browser harness additionally saved a prediction with the exact versioned passage and verified its independent readback. Approved briefs preserve summaries and evidence, with saving and reopening tested in the browser harness.
- **Website and fresh chat.** Native ChatGPT rendered RoboHarm's source sections, scoring text, publisher link and linked-source shelf. The Robocurve job-to-RoboHarm link and Back passed in the browser harness. A fresh native Work chat discovered the LinkTrail composer mention and read the existing QA workspace and ACT source through LinkTrail. The activity showed the open operation, but the host displayed only the chat response in that view. [Open ACT PDF, native QA chat](https://chatgpt.com/c/6b1b1ab4-4a6c-83e8-a71a-4e897f17ca87)
- **Continuity.** The native **Summarize this chat** action prepared an editable request, then ChatGPT returned a review for a brief with one exact saved-source anchor. Approved it and independently read the brief from MCP. A second fresh Work chat retrieved the title, next question and ACT page 3 from the same workspace without the prior conversation being pasted. [Fresh brief recovery](https://chatgpt.com/c/6b1b1c9e-c8c4-83e8-80f1-1ddc6a238824)

The reader accepts public PDFs up to 14,000,000 bytes and 60 pages, with up to 400,000 bytes of extracted text, 192 KiB per chunk, up to four concurrent chunk calls, and an eight-second index budget. PDFs over 6,000,000 bytes use on-demand asset loading. The reader keeps the original link and offers the extracted text or publisher HTML when available.

- **Larger native PDFs.** After refreshing LinkTrail in Brave, opened the 13.24 MB OpenVLA PDF in native ChatGPT and verified original pages 1 and 12 and their selectable text. The isolated browser harness additionally counted 18 of 68 chunks before page one painted. The 6.19 MB Diffusion Policy PDF indexed through the live local MCP.
- **Robocurve collection.** The private Robocurve workspace has 22 source records, including all 13 entries from the official index, plus the role, evaluation harness, task rubric, benchmark catalog, run browser and a linked paper PDF. The existing oversized AutoEval paper is an original-only link. Local MCP readback verified the Interview Prep brief and two evidence-backed practice questions. [Source inventory](robocurve-research.md)
- **Current private-tunnel demo.** A fresh native Work conversation opened ACT from the LinkTrail mention and selected the original PDF text on page 3. **Explain this** sent immediately while the paper stayed visible. ChatGPT connected RoboHarm and Ember-0 and labeled independent grasp verification as an untested hypothesis. In Studio the five-action trace showed five uncorrected actions with verification off and zero with it on. Interview Prep displayed the source and saved an answer in one click. **Summarize and save** persisted the brief in the existing visible panel after the server began verifying exact evidence before staging the save. [Native research demo](https://chatgpt.com/c/6b1b22ce-39a0-83e8-98d0-0428942a9872)
- **Current fresh-chat retrieval.** A separate Work conversation read the saved brief, its exact next question and all three source anchors. The ACT citation returned to original page 3 with selectable text. [Native fresh-chat recovery](https://chatgpt.com/c/6b1b2484-eb84-83e8-ba1c-111023bfa66b)
- **Rhoda continuation.** The supplied native DVA chat showed five existing sources and a generic brief review during exploration. Local MCP independently confirmed the five sources and saved **Generalization and emerging robot capabilities** with the Rhoda inverse-dynamics section, OpenVLA page 22, and the next question about testing separated recognition, planning and physical completion across DVA, VLA and WAM. Automatic public imports are enabled in Rhoda and as the preference for new workspaces.

The in-panel practice flow uses a question template selected from saved source text or the current passage. It displays the evidence, offers a self-check, and can save the answer with versioned provenance. Model feedback remains a separate ChatGPT action. Refresh the native plugin after the reader resource URI change.

Explicit in-app saves for highlights, questions, hypotheses, Studio predictions and practice answers apply immediately. The Briefs view requests a summary in ChatGPT and commits only its own correlated request. Chat-started proposals have a recoverable Reviews view and inline review card. A workspace can opt in to automatic additions of requested public links. Refresh the plugin to discover the new tool descriptors and reader resource.

The personal public-import default applies to new workspaces, while existing ones retain their explicit setting. Import receipts distinguish indexed content, original-only fallbacks and failures, with direct navigation and individual retry where applicable. The live local batch test separates indexed content, an original-only fallback above the configured reader budget, and failure without discarding successful results.

[First use and reference patterns](first-use-and-reference-patterns.md) gives the teaching-and-reopen workflow and concrete checks drawn from the public Bits & Bolts and MCP Apps examples.

- [x] Public-source browser rehearsal displayed the original block-stacking images in the pinned eight-page arXiv robotics PDF. Approved a brief anchored to Ember-0 and RoboHarm, reopened it, drafted a follow-up and verified versioned evidence navigation. Native recording remains pending.

Interview Prep combines source discovery, practice and saved prep. ChatGPT can propose up to five sources with a reason for each and use one approval to create or update the workspace. The reader asset tool is app-only and no longer declares its own widget. Native tool refresh and PDF sandbox verification remain separate checks.

- [x] Integrated Studio into the reader. The local host harness verified both synthetic trace outcomes, prediction before reveal, explicit approval, fresh readback of the saved practice attempt and 390 px layout.
- [x] Added ChatGPT output template metadata to model-generated previews. The MCP regression verifies the preview token and app-only commit, with no mutation during preview. Native preview rendering remains to be reproduced.

See [current and proposed architecture diagrams](architecture-diagrams.md) for the application, Studio and event boundaries. The standalone Studio prototype demonstrates a labeled synthetic trace independently of ChatGPT.
Hosted Node deployment gates: [release checklist](deployment-release-checklist.md). Public website, privacy, terms and support copy: [page drafts](public-pages-draft.md). Draft publication still requires owner-provided identity and operational details.

Updated December 10, 2026. Submission deadline **4 p.m. Pacific**.

## Verified

- [x] Standalone repo, reproducible build, committed starting point and official MCP/App SDK registration.
- [x] Real Robocurve job import and original link provenance. Followed its RoboHarm link and independently verified XDOF Ember-0 evidence.
- [x] Workspace creation and ownership, source and passage versions, history, search, approval previews, idempotent saves, and fresh persistence readback.
- [x] Browser host harness exercised selection context, explicit editable message, context removal, mobile fallback, confirmed saves, independent practice and opt-in reading progress.
- [x] MCP Inspector listed the tools and called workspace discovery. It now reports zero schema errors and one warning in the OpenAI extensions-generated `search_mentions` metadata schema; LinkTrail's seven owned permissive output schemas were replaced with explicit contracts. The live MCP test recreated the Robocurve-to-XDOF evidence workflow and saved an untested hypothesis.
- [x] Recorded a 57-second local preview with live MCP calls and independent save readback. Reproduce it with `python3 web/record_local_demo.py /tmp/linktrail-preview.webm`.
- [x] API credits handoff. The grant is already available and the user has their API key configured.
- [x] Plugin metadata template, archive allowlist and CRC verification, submission copy, and verified planning/build thread IDs.

## Verified checks

- December 10 demo build: 24 tests with live sources, four browser harnesses, package checks and [private GitHub CI](https://github.com/jwalin-shah/linktrail/actions/runs/48660237171) passed.
- `npm run typecheck` and `npm run build` passed.
- `LINKTRAIL_LIVE_SOURCES=1 npm test` passed all 15 tests, including OAuth claim checks, PDF indexing, generic cross-topic connections, cancellation and reading continuity.
- `python3 web/browser_check.py` passed the six browser-harness scenarios.
- `npm audit --omit=dev` reported zero advisories at handoff.

## Continuation checks

- [x] Rebuilt from `9babda0` and reran all 10 tests, all six browser-harness scenarios, the package template check and the production dependency audit.
- [x] Followed the Robocurve posting’s `plot` link to the arXiv abstract, then the publisher’s **HTML (experimental)** link to the versioned full text. Jumped to Introduction, highlighted text, and verified its exact passage, URL, section and version reached the emulated host. The question requested an editable draft. The PDF path offered the original arXiv URL.
- [x] Kept all passage action buttons within the selection panel. The regression reproduced at 390 px before the fix and passed at 390, 540 and 1280 px after it.
- [x] Added a bounded PDF.js reader for authorized public PDFs: original page graphics, equations, selectable text, page/version-aware selection, reading-position restore, and an original-document fallback. The deterministic PDF harness passed page navigation, selection, saved highlights, figure provenance and forced asset failure. Native ChatGPT rendered original ACT and OpenVLA pages with selectable text. The native fallback under asset failure remains pending.
- [x] Added a safe HTML figure renderer with original captions and provenance. It only renders sanitized raster assets delivered by LinkTrail; arbitrary scripts and unrestricted iframes remain disabled.
- [x] Generalized cross-workspace connections around the active question, selected passage and workspace objective. An unrelated wetlands topic passed and source evidence remains separate from suggested comparisons and untested hypotheses.
- [x] Upgraded reading state to source/version/section progress with stable event deduplication, pre-navigation checkpoints, opt-in/pause/delete controls and no inferred-understanding claim. Added explicit write-preview cancellation and server-side reauthorization checks.
- [x] Added pinned CI for typecheck, build, deterministic tests and package checks. The [workflow passed on `1534a00`](https://github.com/jwalin-shah/linktrail/actions/runs/48669938450).
- [x] The registered tunnel started against the isolated public-fixture demo on port 3484. Local readiness and MCP initialization passed. Native ChatGPT independently exercised the private connection in the final demo and fresh-chat recovery.
- [x] Verified the owner's ZIP upload in Business / `pluginhackathon`. Platform shows [LinkTrail 1.0.0 · Draft](https://platform.openai.com/plugins/manage/plugins_6b1b3481ef188191847bead64e2a7a64), **Needs attention**, and **Not published**. This version contains a private app reference and Platform shows no MCP servers connected.

## Next in order

The owner approved the isolated DigitalOcean Droplet. The committed Node image and Caddy are running with a new empty Docker volume. [HTTPS health](https://linktrail-143-198-134-144.sslip.io/healthz) returned 200. The public MCP route returns 503 until Auth0 is ready. Platform has the uploaded local-reference draft. The hosted package and public listing setup are tracked in the [deployment checklist](deployment-release-checklist.md).

- [ ] **Hosted authentication and persistence.** Configure Auth0 and verify authenticated access, user isolation and state after restart on the provisioned host.

- [ ] **Remaining native acceptance checks.** Recheck the global sidebar entry, saved-resource mentions, context replacement and clearing, editable drafts, fresh Work widget mount and native reader fallback. The recorded private-tunnel workflow and its [verified chat IDs](THREAD-IDS.md) are complete.
- [ ] **Hosted MCP package and connection.** After Auth0 is ready, verify the public endpoint, build the package with the remote MCP declaration, and check whether Platform accepts it as a new version or requires a separate draft. Run tool discovery and one authenticated end-to-end write/read.
- [x] **Platform draft ZIP upload.** Version 1.0.0 uploaded. The live Cerebral Valley form asks for the upload, and lists no directory-review requirement. Record the receipt as an upload only. Hosted readiness and the directory findings remain open.
- [x] **One-minute native demo.** `LinkTrail-Demo-For-Submission.mp4` is 56.8 seconds and 2,829,352 bytes with the owner's narration. It follows one native workflow from an empty workspace and live ACT PDF import to Figure 4, a synthetic check, a saved brief, and independent fresh-chat recovery. [Voiceover and rubric](submission-runbook.md#voiceover-for-the-final-cut).
- [ ] **Final form.** Confirm the team roster and name, use the verified thread IDs and feature copy, attach the demo, confirm the observed draft ZIP upload, and obtain owner review before submitting.
- [ ] **After the deadline gates.** Verify native deep links, or add file entrypoints, PDF anchors, hosted proactive discovery and Dots only if the core requirements are complete.

## Paper reader acceptance in ChatGPT

1. In a fresh ChatGPT conversation, open LinkTrail beside the conversation. At actual panel width, confirm the paper text, controls, and section navigation fit. Check the workspace switcher and back button.
2. Follow the job posting’s `plot` link, open the publisher’s HTML, jump to a section, and verify the original-source action. Check what the reader shows for figures and equations. Open the PDF fallback at the publisher.
3. Highlight one passage, replace it with a second, and then clear it. Check that the composer reflects each change. Use **Explain this**, edit the draft, and send it. Verify ChatGPT answers from the selected passage and names the correct source.
4. Run RoboHarm → XDOF, confirm that 57% refers to declarations of `done`, then save the proposed experiment as a hypothesis. Reopen in a fresh chat and retrieve the same saved item. Verify reading position separately with tracking enabled.

## Verification matrix

| Check | Surface | Status |
| --- | --- | --- |
| Original job link, child source, XDOF evidence, source-linked 404 fallback | Live public retrieval | PASS |
| Missing/malformed URL, blocked destination, private workspace, source revision, stale write, timed-out retry, deduplication, fresh DB read | Node tests | PASS |
| Tool discovery and live end-to-end write/read | MCP Inspector and local MCP integration tests | PASS. 0 errors; one SDK-generated mention-schema warning. |
| Selection context including original URL and resolved URL, no automatic message, user-triggered draft, cancel, save/reopen | Browser with emulated MCP Apps host and real backend | PASS |
| Linked arXiv abstract, versioned HTML, section jump, selection, and PDF fallback | Browser with emulated MCP Apps host and real backend | PASS |
| Original PDF pages, selectable text, page/version selection, figures and fallback | Browser harness and native ChatGPT | Harness PASS. Native ACT pages 1–3, Figure 3, exact selection and grounded answer verified. Native OpenVLA pages 1 and 12 verified. Native fallback still pending. |
| Unrelated-topic connections; evidence versus suggestions/hypotheses | Node integration tests | PASS |
| Source/version/section reading continuity and write cancellation | Node and browser harnesses | PASS locally |
| Local package template and ZIP entry checks | Package check and test archive | PASS |
| Listing inputs | Plugin Eval | FAIL. Website, privacy and terms URLs missing. |
| Draft ZIP upload | Platform | PASS. The local-reference package appears as version 1.0.0 · Draft. Review finds `.app.json`, absent listing URLs and absent icon. MCPs shows no connection. |
| Hosted endpoint and OAuth | DigitalOcean and Platform | HTTPS `/healthz` 200. `/mcp` returns 503 until Auth0 is configured. Hosted tool scan and authenticated continuity are pending. |
| Actual ChatGPT panel, message handling, @mentions and sidebar | Native ChatGPT | Private connection refresh, viewer, natural-language import, ACT PDF, contextual one-click explanation, Studio and Interview Prep verified. Plugin composer mention and fresh Work data readback verified. Saved-resource mentions, global sidebar entry and fresh Work widget mount pending. |
| Native one-minute demo | Recorded native ChatGPT | PASS. Narrated cut is 56.8 seconds, 2,829,352 bytes, 1920×1080 H.264 with AAC audio. |
| Final form and receipt | Hackathon submission | PENDING. Draft ZIP upload is verified. Video, tool description, thread IDs and owner review remain. |
| Dots/MCP Events | Native ChatGPT | NOT TESTED. Stretch scope. |

[Submission thread IDs](THREAD-IDS.md) · [Copy-ready handoff](HANDOFF.md)
