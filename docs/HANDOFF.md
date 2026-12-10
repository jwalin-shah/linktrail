# LinkTrail handoff

## Paste into the next Codex chat

> Continue LinkTrail for the Built for ChatGPT Hackathon. Open the private repository https://github.com/jwalin-shah/linktrail on `main` at the latest commit. If it is absent from the new workspace, clone it with the signed-in GitHub account before starting. The core build is anchored at `5fb2cb3`. Start with [the tracker](docs/TRACKER.md), [submission runbook](docs/submission-runbook.md), and [verified thread IDs](docs/THREAD-IDS.md). The event deadline is December 10, 2026 at 4 p.m. Pacific. The user already has their OpenAI API key and project configured. The Business organization's $250 hackathon grant was active, with $249.94 available when checked on December 10 and an expiration of January 8, 2027. Use the existing `pluginhackathon` project if a specific approved API test needs it. LinkTrail itself uses the native ChatGPT model and requires no model API calls. Keep keys out of chat, Git, logs, recordings, and the plugin ZIP.
>
> Resume from the existing implementation. The local TypeScript build, public-source workflow, MCP protocol tools, and browser bridge verification passed. First rerun the checks in README. Then finish the private ChatGPT test using the LinkTrail Secure MCP Tunnel registered in the Business organization and scoped to Jwalin Shah's Workspace. Its tunnel ID is `tunnel_6b1af2d7362c8191b5d5db032de2b18a`. Use the already configured credential if it has Tunnels Use permission for that scope. If it fails, record the exact missing permission or host error and route only that unblock to the owner. Verify the runtime is connected and healthy. In ChatGPT, install the private custom server and verify opening the panel, highlighting and replacing or clearing context, and sending an editable contextual prompt. Record the actual demo chat ID in `docs/THREAD-IDS.md`.
>
> Run the original demo as one real workflow: import the Robocurve job post, follow its actual link to RoboHarm, select the Scoring passage, ask ChatGPT a contextual question, retrieve XDOF's 57% evidence with the correct denominator, propose a controlled task-state verification experiment, save it as an untested hypothesis, then reopen or fetch it from a fresh backend read. Record a real one-minute native screen capture under 200 MB.
>
> In parallel, use only an approved host for the separate stable HTTPS MCP endpoint with durable storage and matching authentication. The private tunnel supports native development. Platform draft upload requires its own supported endpoint configuration. The Platform `pluginhackathon` project displayed “Complete identity verification” at the upload entry. Recheck that owner gate and follow `docs/submission-runbook.md` to build and verify the actual draft ZIP once the endpoint is live. The owner reviews the form and submits. Keep the tracker, submission copy and thread-ID list current. No public publishing or paid infrastructure without approval. Record only what actually worked in each test surface.

## First commands

```sh
gh repo clone jwalin-shah/linktrail
cd linktrail
npm ci
npm run build
LINKTRAIL_LIVE_SOURCES=1 npm test
npm run seed
npm start
```

Start from the existing checkout. For a single endpoint serving native testing and the Platform draft, use the existing Node container on an owner-approved DigitalOcean host with persistent `/data`, authenticated HTTPS and public demo sources. See [TRACKER.md](TRACKER.md) for the Sites compatibility assessment and release gates. Use a new database through `LINKTRAIL_DB` for a fresh recording. The previously registered Secure MCP Tunnel is an alternative for private testing.

## API grant readback

The owner already has API credentials. The grant is active in the Business organization. Both the Credit Grants ledger and Billing Overview displayed **$249.94 remaining** at the time of inspection. [Credit Grants](https://platform.openai.com/settings/organization/billing/credit-grants) · [Billing Overview](https://platform.openai.com/settings/organization/billing/overview)

The API grant covers eligible API usage. The native tunnel also requires an account credential with the appropriate **Tunnels Use** permission. The Platform plugin upload separately requires a verified developer identity. [Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) · [Plugin upload](https://developers.openai.com/plugins/deploy/submission)
