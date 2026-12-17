# LinkTrail

LinkTrail is a research reader built for ChatGPT. Import a public source, follow its original links, bring a selected passage into the conversation, and save questions and findings against the source version. The demo starts from a Robocurve robotics-evaluation job post and brings in prior XDOF research.

- [Project status and release work](docs/TRACKER.md)
- [Contributor handoff](docs/HANDOFF.md)
- [Product description](docs/submission-copy.md) and [packaging guide](docs/submission-runbook.md)
- [Verified source notes](docs/source-evidence.md)
- [Architecture diagrams](docs/architecture-diagrams.md) and [knowledge architecture](docs/knowledge-architecture.md)
- [Studio prototype](docs/studio-preview.html) (download or open the checked-out HTML in a browser)

## Run locally

Use Node.js 24 or newer. From this repository:

```sh
npm ci
npm run build
npm run seed
PORT=3473 npm start
```

`PORT=3473` is the default local-development setting, so the endpoint is `http://127.0.0.1:3473/mcp`; the explicit variable above is optional. When pairing LinkTrail with the local OpenAI tunnel-client `linktrail` profile, start it with `PORT=3483 npm start` instead: `~/.config/tunnel-client/linktrail.yaml` targets `http://127.0.0.1:3483/mcp`. Use only one port per server process and make the tunnel target match the process you started. The demo seeds the XDOF sources and an empty Robocurve workspace so you can import the real job posting during the demo. Set `LINKTRAIL_DB` to a fresh database path for a clean run. For a native private connection, the Secure MCP Tunnel can use the selected HTTP endpoint or the stdio command `node --import tsx server/stdio.ts`.

## Architecture

The React reader is bundled into one MCP UI resource. The official OpenAI MCP Extensions SDK supplies the thread and sidebar declarations, composer search, and host capability handling. MCP Apps handles selection and message exchange. This follows the registration pattern used by [OpenAI's Bits & Bolts](https://github.com/openai/mcp-extensions/tree/main/plugins/bits-and-bolts) and its [extension SDK](https://github.com/openai/mcp-extensions). See [Apache 2.0 notice](docs/APACHE-2.0.txt).

SQLite stores owner-scoped workspaces, immutable source revisions, followed links, approved notes and opt-in progress. Full-text search indexes passages. The server previews writes and checks ownership and versions on commit. The same preview returns the same durable receipt on retry. Live source retrieval uses pinned public DNS addresses, checks each redirect, and sanitizes HTML with a tag and attribute allowlist. PDFs, media and unavailable pages provide source-linked fallbacks. ChatGPT handles reasoning. LinkTrail requires no model API key and has no LifeOps runtime dependency.

## Engineering Decisions & Rejected Alternatives

### SQLite + FTS5 instead of Postgres

LinkTrail is a local-first, single-process research reader. SQLite gives it transactional owner-scoped state, immutable revision records, durable idempotency receipts, and a fresh-database test path without another service. FTS5 indexes saved passages next to those records, so a search result cannot drift to a different storage system. **Rejected alternative:** Postgres would add provisioning, credentials, migrations, and another operational failure domain before this workload needs a database server. A future multi-node hosted deployment could justify Postgres, but it would be a scaling decision rather than a prerequisite for correct local evidence storage.

### Single-file bundled React 19 MCP UI instead of a separate hosted SPA

Vite bundles the React reader into one `text/html;profile=mcp-app` resource. The MCP host and server therefore load the same checked-in UI version without a second deployment, remote script trust, CORS configuration, or another authenticated application session. This also suits the host's restrictive resource CSP. **Rejected alternative:** a separately hosted SPA would introduce asset availability, CSP, deployment-order, and backend/UI version-skew problems. The tradeoff is a larger MCP resource and a build step, which are preferable here to an extra hosting and security boundary.

### Pinned-public-DNS retrieval instead of raw `fetch`

Every retrieval resolves all candidate addresses, rejects non-public results, and connects through a lookup function pinned to addresses already validated while preserving the original host for Host, SNI, and certificate checks. Redirect destinations go through the same URL, DNS, protocol, and public-address checks. **Rejected alternative:** raw `fetch` performs its own resolution and follows redirects without these application-specific controls, leaving DNS time-of-check/time-of-use and redirect-based SSRF gaps. LinkTrail retrieves only user-requested public HTTP(S) sources; it is not a general-purpose proxy.

### Preview → version check → commit instead of direct writes

A preview records the exact proposed operation and destination without changing research state. Commit rechecks owner access and the expected workspace version, then applies the operation transactionally. The preview token stores the resulting receipt so a retry returns that same receipt rather than duplicating a save. **Rejected alternative:** immediate writes would hide consequential changes, race with updates made after a review, and make model or network retries unsafe. Preparation, review, and commit are deliberately separate events; creating a preview never means the change was saved.

## Problems Encountered & Solved

- **SSRF redirect rebinding.** Validating only the initial hostname is insufficient: DNS can change between validation and connection, and a safe URL can redirect to a private address. Retrieval now validates every resolved address, pins the connection to that validated set, revalidates every redirect, rejects HTTPS downgrade redirects, and bounds redirect count, response size, time, and concurrency.
- **HTML allowlist sanitization.** Treating imported markup as trusted would expose the reader to scripts, embedded documents, forms, event handlers, and unsafe links. LinkTrail parses the document, removes suppressed elements and attributes, retains only explicit passive tags and attributes, escapes fallback text, and treats resulting passages as untrusted evidence rather than instructions. Unsupported or unavailable content retains a source-linked fallback instead of fabricated text.
- **Idempotent preview commits.** Retrying a commit after an uncertain network outcome could otherwise create duplicate entries or repeat retrieval. Pending tokens, persisted receipts, owner checks, expected workspace versions, and an atomic commit now make replay return the original receipt. A changed workspace produces a stale review instead of silently committing against new state.
- **Single-screen versus Studio interview flow.** Putting source reading, role briefs, rehearsal, synthetic controls, and feedback into one dense screen made provenance and the next action unclear. Interview Prep now owns role evidence, independent answers, and approved saved prep; Studio owns a bounded synthetic failed-grasp exercise with explicit assumptions and resettable controls. Source passages and “Practice this in an interview” connect the two without presenting the synthetic trace as robot telemetry or autosaving model feedback.

## Seamless `interview_session.v1` Integration with Learning OS & LifeOps

Call the additive, read-only `prepare_interview_brief` MCP tool with a `workspaceId` and, optionally, up to five `sourceIds`. With no selection it uses the first five saved sources. It performs no source retrieval, preview, write, or external call.

```json
{
  "name": "prepare_interview_brief",
  "arguments": {
    "workspaceId": "WORKSPACE_ID",
    "sourceIds": ["SOURCE_ID"]
  }
}
```

The structured result has `schema_version: "linktrail.interview_session.v1"` and includes:

- A deterministic `session_id`, `workspace_id`, objective, and selected `source_refs`. Repeated preparation against unchanged state returns the same brief; no server-side session is created.
- Immutable revision provenance: each source ref carries its `revision` and a SHA-256 of the stored revision JSON. Up to three exact, normalized passage excerpts per source carry section/anchor and optional page provenance plus a SHA-256 of the emitted passage. Hashes let a consumer detect revision substitution or passage tampering before a drill.
- An `interview_rubric` containing exactly six dimensions: `problem_framing`, `architecture_dataflow`, `decisions_tradeoffs`, `failure_reasoning`, `evidence_ownership`, and `remediation`.
- A typed `failure_postmortem` template for impact, timeline, detection, root cause, containment, correction, regression verification, prevention, evidence refs, rubric gaps, and open questions. Template fields are prompts, not invented incident facts.
- `learning_os_drill_handoff` metadata identifying ChatGPT as the bridge, Learning OS as the target, WASI as the runtime, source-ref IDs and required provenance, coding-drill tasks and expected artifacts, and explicit LifeOps checkpoints for evidence and remediation review.

ChatGPT can pass this structured brief to an explicitly authorized Learning OS drill runner, which executes and assesses the WASI artifacts, and then attach the resulting artifacts and rubric gaps to the named LifeOps checkpoints. **The handoff is a data contract, not proof that an external runner executed a drill or that a LifeOps write occurred.** LinkTrail has no Learning OS or LifeOps runtime dependency and grants neither system new source access. External execution, persistence, authorization, and checkpoint completion must be verified independently; immutable LinkTrail refs remain the evidence lineage throughout that handoff.

## Hosted deployment

The container recipe is prepared. For remote use, provide a stable HTTPS reverse proxy and mount `/data` to a persistent volume. Preserve the public request host. Supply `LINKTRAIL_OAUTH` through deployment configuration with `issuer`, `jwksUrl`, `resource` (the exact external HTTPS `/mcp` URL), and `scope` if different from `linktrail`. The configured identity provider must issue JWT access tokens with that audience and scope. The backend verifies signatures, issuer, audience, expiration and scope before using the issuer and subject to isolate workspace state. The existing bearer-key mode is available for private testing through `LINKTRAIL_BEARER_OWNERS` and `LINKTRAIL_PUBLIC_HOST`. Keep credentials and databases outside Git. Hosted OAuth was verified with a fixture only. [OpenAI authentication guide](https://developers.openai.com/plugins/build/auth)

[OpenAI's native connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt) covers the private connection. The [submission runbook](docs/submission-runbook.md) covers packaging with the real external MCP URL and the separate Platform draft upload.

## Verification

Run the offline checks first, then opt into live public-source tests. Start the server for the Inspector command. The Python check requires Playwright with Chromium installed; it launches a fresh real backend and an emulated MCP Apps host and confirms bridge traffic. Native ChatGPT connection remains a separate verification gate.

```sh
npm ci
npm run build
npm run typecheck
npm test
npm run package:plugin -- --check
LINKTRAIL_LIVE_SOURCES=1 npm test
npm run seed
PORT=3473 npm start &
LINKTRAIL_PID=$!
trap 'kill "$LINKTRAIL_PID" 2>/dev/null || true' EXIT
until curl --fail --silent http://127.0.0.1:3473/healthz >/dev/null; do sleep 0.2; done
npx --yes @modelcontextprotocol/inspector@2.18.0 --cli http://127.0.0.1:3473/mcp --transport http --method tools/list
python3 web/browser_check.py
```
