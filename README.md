# LinkTrail

LinkTrail is a research reader built for ChatGPT. Import a public source, follow its original links, bring a selected passage into the conversation, and save questions and findings against the source version. The demo starts from a Robocurve robotics-evaluation job post and brings in prior XDOF research.

- [Project tracker and TODO list](docs/TRACKER.md)
- [Handoff prompt for the next Codex chat](docs/HANDOFF.md)
- [Submission thread IDs](docs/THREAD-IDS.md)
- [Submission copy](docs/submission-copy.md) and [upload and demo runbook](docs/submission-runbook.md)
- [Verified source notes](docs/source-evidence.md)
- [Architecture diagrams](docs/architecture-diagrams.md) and [knowledge architecture](docs/knowledge-architecture.md)
- [Studio prototype](docs/studio-preview.html) (download or open the checked-out HTML in a browser)

## Run locally

Use Node.js 24 or newer. From this repository:

```sh
npm ci
npm run build
npm run seed
npm start
```

The server listens on `http://127.0.0.1:3473/mcp`. The demo seeds the XDOF sources and an empty Robocurve workspace so you can import the real job posting during the demo. Set `LINKTRAIL_DB` to a fresh database path for a clean run. For a native private connection, the Secure MCP Tunnel can use this HTTP endpoint or the stdio command `node --import tsx server/stdio.ts`.

```sh
npm run typecheck
LINKTRAIL_LIVE_SOURCES=1 npm test
npx --yes @modelcontextprotocol/inspector@2.18.0 --cli http://127.0.0.1:3473/mcp --transport http --method tools/list
python3 web/browser_check.py
npm run package:plugin -- --check
```

The Python test uses Playwright with Chromium installed. It runs an emulated MCP Apps host against a fresh real backend and confirms bridge traffic. The native ChatGPT connection is a separate verification gate.

## Architecture

The React reader is bundled into one MCP UI resource. The official OpenAI MCP Extensions SDK supplies the thread and sidebar declarations, composer search, and host capability handling. MCP Apps handles selection and message exchange. This follows the registration pattern used by [OpenAI's Bits & Bolts](https://github.com/openai/mcp-extensions/tree/main/plugins/bits-and-bolts) and its [extension SDK](https://github.com/openai/mcp-extensions). See [Apache 2.0 notice](docs/APACHE-2.0.txt).

SQLite stores owner-scoped workspaces, immutable source revisions, followed links, approved notes and opt-in progress. Full-text search indexes passages. The server previews writes and checks ownership and versions on commit. The same preview returns the same durable receipt on retry. Live source retrieval uses pinned public DNS addresses, checks each redirect, and sanitizes HTML with a tag and attribute allowlist. PDFs, media and unavailable pages provide source-linked fallbacks. ChatGPT handles reasoning. LinkTrail requires no model API key and has no LifeOps runtime dependency.

## Hosted deployment

The container recipe is prepared. For remote use, provide a stable HTTPS reverse proxy and mount `/data` to a persistent volume. Preserve the public request host. Supply `LINKTRAIL_OAUTH` through deployment configuration with `issuer`, `jwksUrl`, `resource` (the exact external HTTPS `/mcp` URL), and `scope` if different from `linktrail`. The configured identity provider must issue JWT access tokens with that audience and scope. The backend verifies signatures, issuer, audience, expiration and scope before using the issuer and subject to isolate workspace state. The existing bearer-key mode is available for private testing through `LINKTRAIL_BEARER_OWNERS` and `LINKTRAIL_PUBLIC_HOST`. Keep credentials and databases outside Git. Hosted OAuth was verified with a fixture only. [OpenAI authentication guide](https://developers.openai.com/plugins/build/auth)

[OpenAI's native connection guide](https://developers.openai.com/plugins/deploy/connect-chatgpt) covers the private connection. The [submission runbook](docs/submission-runbook.md) covers packaging with the real external MCP URL and the separate Platform draft upload.
