# LinkTrail project tracker

Updated December 10, 2026. Submission deadline **4 p.m. Pacific**.

## Verified

- [x] Standalone repo, reproducible build, committed starting point and official MCP/App SDK registration.
- [x] Real Robocurve job import and original link provenance. Followed its RoboHarm link and independently verified XDOF Ember-0 evidence.
- [x] Workspace creation and ownership, source and passage versions, history, search, approval previews, idempotent saves, and fresh persistence readback.
- [x] Browser host harness exercised selection context, explicit editable message, context removal, mobile fallback, confirmed saves, independent practice and opt-in reading progress.
- [x] MCP Inspector listed 13 tools and called workspace discovery. It reported zero schema errors and 15 warnings about permissive fields. The live MCP test recreated the Robocurve-to-XDOF evidence workflow and saved an untested hypothesis.
- [x] Recorded a 57-second local preview with live MCP calls and independent save readback. Reproduce it with `python3 web/record_local_demo.py /tmp/linktrail-preview.webm`.
- [x] API credits handoff. The grant is already available and the user has their API key configured.
- [x] Plugin metadata template, archive allowlist and CRC verification, submission copy, and verified planning/build thread IDs.

## Verified checks

- `npm run typecheck` and `npm run build` passed.
- `LINKTRAIL_LIVE_SOURCES=1 npm test` passed all 10 tests, including OAuth claim checks with signed fixture tokens.
- `python3 web/browser_check.py` passed the six browser-harness scenarios.
- `npm audit --omit=dev` reported zero advisories at handoff.

## Next in order

- [ ] **Native ChatGPT test.** Start the registered private LinkTrail tunnel with a credential that has Tunnels Use for the correct Business organization. Verify tunnel health and create the private ChatGPT connection. Exercise the thread panel, sidebar, @mentions, context replacement and clearing, editable message and reopen. Add the resulting chat ID.
- [ ] **Stable draft endpoint.** Deploy on an approved HTTPS host with persistent storage and verified authentication. Run tool discovery and one authenticated end-to-end write/read on the live endpoint.
- [ ] **Platform draft.** Developer identity verification blocked the upload entry. Recheck after the owner resolves it. Build the endpoint-linked ZIP, upload as a draft after review, and record the actual draft ID/status. Public directory review is a separate optional step.
- [ ] **One-minute native demo.** Record the complete native workflow and check duration and file size. See the [script](submission-runbook.md#one-minute-storyboard).
- [ ] **Final form.** Confirm team roster and name, use the verified thread IDs and feature copy, attach the demo, confirm the successful draft upload, and obtain owner review before submitting.
- [ ] **After the deadline gates.** Verify native deep links, or add file entrypoints, PDF anchors, hosted proactive discovery and Dots only if the core requirements are complete.

## Verification matrix

| Check | Surface | Status |
| --- | --- | --- |
| Original job link, child source, XDOF evidence, source-linked 404 fallback | Live public retrieval | PASS |
| Missing/malformed URL, blocked destination, private workspace, source revision, stale write, timed-out retry, deduplication, fresh DB read | Node tests | PASS |
| Tool discovery and live end-to-end write/read | MCP Inspector and local MCP integration tests | PASS |
| Selection context including original URL and resolved URL, no automatic message, user-triggered draft, cancel, save/reopen | Browser with emulated MCP Apps host and real backend | PASS |
| Local package template and ZIP entry checks | Package check and test archive | PASS |
| Listing inputs | Plugin Eval | FAIL. Website, privacy and terms URLs missing. |
| Hosted endpoint and draft ZIP acceptance | Platform | NOT TESTED. Stable endpoint and developer identity pending. |
| Actual ChatGPT panel, message handling, @mentions and sidebar | Native ChatGPT | NOT TESTED. Tunnel runtime credential pending. |
| Native one-minute demo and final form | Hackathon submission | NOT TESTED. Requires native run and successful ZIP upload. |
| Dots/MCP Events | Native ChatGPT | NOT TESTED. Stretch scope. |

[Submission thread IDs](THREAD-IDS.md) · [Copy-ready handoff](HANDOFF.md)
