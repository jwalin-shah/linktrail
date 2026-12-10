# LinkTrail project tracker

Longer-term product direction and proposed acceptance tests: [Knowledge architecture](knowledge-architecture.md).

[Live evaluation workflow](live-evaluation.md) records the current source, approval, Studio and fresh-readback checks.

[Native evaluation checklist](native-evaluation.md) includes the copy-ready Tasklet prompt, pass conditions, friction measurements and rubric evidence.

[XDOF continuity demo](xdof-demo.md) lays out the evidence, conversation brief and fresh-chat readback for a one-minute recording.

[Plugin surfaces](plugin-surfaces.md) records the live 15-tool inventory, tunnel versus hosted submission, and Events/Dot acceptance gates.

The in-panel practice flow uses a question template selected from saved source text or the current passage. It displays the evidence, offers a self-check, and can save the answer with versioned provenance. Model feedback remains a separate ChatGPT action. Refresh the native plugin after the reader resource URI change.

Pending writes now have a recoverable Reviews view and an inline review card. The workspace can opt in to automatic additions of requested public links only; writes such as briefs retain review. Refresh the plugin to discover the new tool descriptors and reader resource.

The personal public-import default applies to new workspaces, while existing ones retain their explicit setting. Import receipts distinguish indexed content, original-only fallbacks and failures, with direct navigation and individual retry where applicable. A local live batch retrieved a public robotics PDF, retained an oversized OpenVLA PDF as an original link, and refused an invalid destination without discarding either successful result.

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

- `npm run typecheck` and `npm run build` passed.
- `LINKTRAIL_LIVE_SOURCES=1 npm test` passed all 15 tests, including OAuth claim checks, PDF indexing, generic cross-topic connections, cancellation and reading continuity.
- `python3 web/browser_check.py` passed the six browser-harness scenarios.
- `npm audit --omit=dev` reported zero advisories at handoff.

## Continuation checks

- [x] Rebuilt from `9babda0` and reran all 10 tests, all six browser-harness scenarios, the package template check and the production dependency audit.
- [x] Followed the Robocurve posting’s `plot` link to the arXiv abstract, then the publisher’s **HTML (experimental)** link to the versioned full text. Jumped to Introduction, highlighted text, and verified its exact passage, URL, section and version reached the emulated host. The question requested an editable draft. The PDF path offered the original arXiv URL.
- [x] Kept all passage action buttons within the selection panel. The regression reproduced at 390 px before the fix and passed at 390, 540 and 1280 px after it.
- [x] Added a bounded PDF.js reader for authorized public PDFs: original page graphics, equations, selectable text, page/version-aware selection, reading-position restore, and an original-document fallback. The deterministic PDF harness passed page navigation, selection, saved highlights, figure provenance and forced asset failure. Native ChatGPT worker/CSP behavior remains unverified.
- [x] Added a safe HTML figure renderer with original captions and provenance. It only renders sanitized raster assets delivered by LinkTrail; arbitrary scripts and unrestricted iframes remain disabled.
- [x] Generalized cross-workspace connections around the active question, selected passage and workspace objective. An unrelated wetlands topic passed and source evidence remains separate from suggested comparisons and untested hypotheses.
- [x] Upgraded reading state to source/version/section progress with stable event deduplication, pre-navigation checkpoints, opt-in/pause/delete controls and no inferred-understanding claim. Added explicit write-preview cancellation and server-side reauthorization checks.
- [x] Added pinned CI for typecheck, build, deterministic tests and package checks. Local equivalents pass; the hosted CI workflow has not run until these changes are pushed.
- [x] The registered tunnel started against the isolated public-fixture demo on port 3484. Local readiness and MCP initialization passed. No successful ChatGPT-side tool invocation was independently verified from this setup.
- [ ] Reopened Platform Plugins in Business / `pluginhackathon`. The latest **Upload Plugin** dialog showed a file chooser without the earlier identity prompt at this stage. Developer identity and upload acceptance remain unverified until a deployable ZIP can be tested.

## Next in order

Deployment decision: Sites supports workspace MCP plugins, but the as-is LinkTrail backend requires Node HTTP, local `node:sqlite`, native `sharp`, worker threads and DNS-pinned retrieval. Sites documents D1/R2 storage and no raw TCP. A Sites port would require backend changes. No Sites deployment was attempted. Use the existing Node container on DigitalOcean once the owner authorizes provisioning or specifies an existing host. Use public demo sources and keep the public directory submission and final form behind owner review.

- [ ] **Hosted authentication and persistence.** Configure the existing OAuth backend, confirm the HTTPS host, mount the persistent data directory, and verify authenticated access, user isolation and state after restart.

- [ ] **Native ChatGPT test.** Verify the private ChatGPT connection and exercise the thread panel, sidebar, @mentions, context replacement and clearing, editable message and reopen. Record the resulting verified demo chat ID.
- [ ] **Stable draft endpoint.** Deploy on an approved HTTPS host with persistent storage and verified authentication. Run tool discovery and one authenticated end-to-end write/read on the live endpoint.
- [ ] **Platform draft.** Developer identity verification blocked the earlier upload entry. The current dialog reaches file selection. Recheck identity requirements when testing the endpoint-linked ZIP. Build the endpoint-linked ZIP, upload as a draft after review, and record the actual draft ID/status. Public directory review is a separate optional step.
- [ ] **One-minute native demo.** Record the complete native workflow and check duration and file size. See the [script](submission-runbook.md#one-minute-storyboard).
- [ ] **Final form.** Confirm team roster and name, use the verified thread IDs and feature copy, attach the demo, confirm the successful draft upload, and obtain owner review before submitting.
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
| Original PDF pages, selectable text, page/version selection, figures and fallback | Deterministic PDF browser harness | PASS locally; native ChatGPT NOT TESTED |
| Unrelated-topic connections; evidence versus suggestions/hypotheses | Node integration tests | PASS |
| Source/version/section reading continuity and write cancellation | Node and browser harnesses | PASS locally |
| Local package template and ZIP entry checks | Package check and test archive | PASS |
| Listing inputs | Plugin Eval | FAIL. Website, privacy and terms URLs missing. |
| Hosted endpoint and draft ZIP acceptance | Platform | NOT TESTED. Stable endpoint pending. The latest file chooser leaves identity acceptance unverified. |
| Actual ChatGPT panel, message handling, @mentions and sidebar | Native ChatGPT | NOT TESTED. Tunnel runtime credential pending. |
| Native one-minute demo and final form | Hackathon submission | NOT TESTED. Requires native run and successful ZIP upload. |
| Dots/MCP Events | Native ChatGPT | NOT TESTED. Stretch scope. |

[Submission thread IDs](THREAD-IDS.md) · [Copy-ready handoff](HANDOFF.md)
