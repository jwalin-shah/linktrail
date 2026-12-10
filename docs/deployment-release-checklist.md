# Private hosted draft: deployment and release checklist

The isolated DigitalOcean host is live with a health-only HTTPS endpoint. The intended outcome is an authenticated remote MCP endpoint for a **private Platform draft**, plus a native ChatGPT test. The owner's separately uploaded reference ZIP is already visible as a [Platform draft](https://platform.openai.com/plugins/manage/plugins_6b1b3481ef188191847bead64e2a7a64) without an MCP connection. Public directory review and publication require separate owner review.

The private Secure MCP Tunnel remains the private/local test path. A hosted endpoint is a separate, isolated environment for Platform’s remote-server draft flow. Do not move the local database, local tunnel key, or private research records into this deployment.

## What is prepared in this repository

- [`../deploy/compose.yaml`](../deploy/compose.yaml) builds the existing Node 24 image, stores SQLite in a persistent Docker volume, and publishes only Caddy’s HTTP/HTTPS ports. The MCP container is not published directly.
- [`../deploy/Caddyfile`](../deploy/Caddyfile) terminates HTTPS, preserves the requested host, proxies to the app, and serves the Platform domain-challenge token as plain text when the owner supplies it.
- [`../deploy/linktrail.env.example`](../deploy/linktrail.env.example) contains placeholders only. Copy it to `deploy/.env` on the host, replace every example value, and never commit the filled file.
- [`../deploy/plugin-auth.example.json`](../deploy/plugin-auth.example.json) is the public OAuth section for the plugin package. Replace the tenant and client ID, then keep the working copy outside the repository. It contains no client secret.
- The default mounted database starts empty at `/data/linktrail.sqlite`. For the native hosted test, sign in as the dedicated demo user and create/import the public XDOF sources through LinkTrail tools. `npm run seed` defaults to `local-demo`; those records will not appear for an Auth0 user and must not be mistaken for hosted test data.

The [approved San Francisco Droplet](https://cloud.digitalocean.com/droplets/628645801) is active. Its Docker Compose configuration validated and built the committed Node image. The provisional `linktrail-143-198-134-144.sslip.io` hostname resolves to the Droplet and serves a trusted TLS certificate. The host-only `compose.bootstrap.yaml` uses `Caddyfile.bootstrap` to allow only [HTTPS health](https://linktrail-143-198-134-144.sslip.io/healthz). `/mcp` returns 503. The deployment uses a fresh Docker volume and no private research data. Auth0 and Platform domain verification remain untested.

### Local validation of prepared files

- Ruby YAML parsing accepted `deploy/compose.yaml`; Node parsed the OAuth JSON template; `git diff --check` passed.
- `npm run package:plugin -- --check --auth-config deploy/plugin-auth.example.json` passed manifest, OAuth shape, and allowlist checks. It correctly reported that the real endpoint is still unconfigured and wrote no ZIP.
- Docker Compose is unavailable on the Mac. On the Droplet, Compose validation, image build, container health and TLS passed. A hosted authenticated persistence test still requires Auth0.

## Owner inputs still required

1. The approved Droplet has a public IPv4 address. The provisional hostname is derived from that address. Verify Platform accepts the exact hostname for domain verification before treating it as the release address. A permanent hostname can use an owner-controlled domain and a reserved IP later.
2. Confirm backup and retention choices for any data stored beyond the test workspace. The default volume survives app restarts and rebuilds on this Droplet.
3. An isolated Auth0 tenant and dedicated test user. No Auth0 tenant, client, API, callback, or live token has been configured or verified.
4. A support contact, privacy contact, publisher identity, retention/deletion policy, and reviewed product/legal copy for public metadata pages.
5. OpenAI Platform access to create a private draft and complete any requested domain challenge. Developer identity verification may still be required by the Platform flow; draft creation is separate from public directory review.

## Deployment sequence

### 1. Create the isolated host and network boundary

- In DigitalOcean, choose the owner’s existing project and an Ubuntu Droplet in the same region as its data volume, if one is used. Check the account’s live plan and credit balance before creating paid resources; this checklist does not select a plan or spend credits.
- Assign a Reserved IP if a stable address is needed across Droplet replacement. Set the domain’s `A` record to that address. Do not add an `AAAA` record unless IPv6 is configured and tested end to end.
- Create a DigitalOcean Cloud Firewall. Allow inbound TCP 80 and 443 from the public internet for HTTPS and certificate/domain checks. Restrict SSH (TCP 22) to the owner’s current administration IP and key. Do not expose port 3473, Docker’s socket, SQLite, or an unauthenticated admin endpoint.
- The supplied Compose file keeps the app on a private Docker bridge and publishes only Caddy on 80/443. Its named `linktrail_data` volume persists across app container rebuilds and restarts on that Droplet; it is not a backup and is lost if the host disk is destroyed. If using a separate DigitalOcean Volume, mount it on the host and arrange an explicit owner-reviewed backup/restore plan before relying on it.
- Install Docker Engine and the Docker Compose plugin using their official instructions. Copy the repository or a reviewed source release to the host; build the image there. Do not copy `data/`, `.env`, tunnel credentials, or local SQLite files.

DigitalOcean references: [Droplet volumes: create and mount](https://docs.digitalocean.com/products/volumes/how-to/create/), [persistent volume mounting](https://docs.digitalocean.com/products/volumes/how-to/mount-unmount/), and [Reserved IP support](https://docs.digitalocean.com/products/networking/reserved-ips/support/).

### 2. Configure Auth0 before starting the public listener

Use a dedicated Auth0 tenant and a dedicated demo user. Do not use an organization’s production identity tenant for the draft unless its owner explicitly approves that scope.

1. In Auth0, create an API whose Identifier is exactly `https://<MCP-host>/mcp` (same scheme, hostname, path, and trailing-slash treatment as the runtime `resource`). Add the `linktrail` permission/scope and configure RS256 access tokens.
2. Enable Auth0’s **Resource Parameter Compatibility Profile** under Tenant Settings → Advanced → Settings. ChatGPT sends the RFC 8707 `resource` parameter; Auth0 documents that without this setting DCR clients can fall back to the userinfo audience and fail. Confirm the resulting access token carries the exact MCP resource as `aud` and includes `linktrail` in `scope`.
3. Create a dedicated OAuth application for ChatGPT. Prefer the package’s supported `provided` client mode to avoid opening unauthenticated dynamic client registration. During the ChatGPT connect flow, copy the exact redirect/callback URL shown by the Platform and add only that URL to the Auth0 application’s Allowed Callback URLs. Choose a client type/authentication method that the live Platform flow accepts. If ChatGPT requires a client secret, enter it only in the Platform’s protected connection UI; never put it in the plugin ZIP, repository, Docker image, or MCP runtime environment.
4. Read Auth0’s `https://<tenant-domain>/.well-known/openid-configuration` and copy the returned `issuer`, `jwks_uri`, `authorization_endpoint`, and `token_endpoint`. Use those exact metadata values, not guessed tenant aliases. If OpenAI’s connection flow requires dynamic registration instead, stop and verify the exact `registration_endpoint` and Auth0’s tenant exposure settings before switching the isolated tenant to DCR; Auth0 documents DCR as allowing anyone to create tenant applications without a token.
5. Set the runtime `.env` `LINKTRAIL_OAUTH` JSON to the exact metadata `issuer` and `jwks_uri`, `resource` equal to `https://<MCP-host>/mcp`, `scope` equal to `linktrail`, and `algorithms` equal to `['RS256']`. The Compose example has the exact shape. Keep issuer including the exact trailing slash returned by discovery.
6. Prepare a separate public OAuth package config (no secret):

   Start from [`../deploy/plugin-auth.example.json`](../deploy/plugin-auth.example.json) and replace the tenant and client ID. Its shape is:

   ```json
   {
     "type": "oauth",
     "authorizationUrl": "https://<tenant-domain>/authorize",
     "tokenUrl": "https://<tenant-domain>/oauth/token",
     "scopes": ["linktrail"],
     "client": {
       "mode": "provided",
       "clientId": "<Auth0 application client ID>"
     }
   }
   ```

   Replace authorization and token URLs with the exact values from Auth0 discovery. Store this file in the owner’s private local directory and pass its path to `npm run package:plugin -- --auth-config ...`; do not commit it. This shape matches the current package validator (`dcr` and `provided` only). Auth0 CIMD may be a better future option, but the current repository packager does not accept `cimd` yet.

Auth0 references: [MCP audience error and Resource Parameter Compatibility Profile](https://support.auth0.com/center/s/article/mcp-audience-error-with-auth0), [Dynamic Client Registration implications](https://support.auth0.com/center/s/article/Dynamic-Client-Registration), and [Auth0’s current MCP client registration overview](https://auth0.com/blog/registering-mcp-clients-with-cimd-in-auth0/). DCR, CIMD, and the `resource` profile remain subject to a real ChatGPT authorization test; no Auth0 compatibility is claimed until it passes.

### 3. Configure the host and start it

1. On the Droplet, from the repository root, copy `deploy/linktrail.env.example` to `deploy/.env`. Set `LINKTRAIL_DOMAIN` to the exact public MCP hostname and replace the Auth0 placeholders in `LINKTRAIL_OAUTH`. Ensure its `resource` is the same URL advertised to ChatGPT: `https://<MCP-host>/mcp`.
2. Create `deploy/challenge/.well-known/` on the host. Do not populate it until Platform supplies the domain challenge token. When supplied, save only the exact token bytes (no JSON, labels, or extra text) at `deploy/challenge/.well-known/openai-apps-challenge`. The Caddy mount is read-only.
3. Confirm DNS resolves the hostname to the host’s public IP and inbound 80/443 are reachable. Then from `deploy/`, run `docker compose config --quiet` and inspect configuration only on the host. Start with `docker compose up -d --build`.
4. Caddy obtains and renews the HTTPS certificate when DNS and inbound 80/443 are valid. Do not set the Platform endpoint to a tunnel URL or a development address. If certificate issuance fails, inspect Caddy’s local logs and fix DNS/firewall first; do not disable TLS.
5. Test `https://<MCP-host>/healthz` returns `200`, `https://<MCP-host>/.well-known/oauth-protected-resource/mcp` returns the expected public resource and issuer metadata, and an unauthenticated `POST /mcp` returns `401` with a protected-resource challenge. Verify the challenge URL returns exactly the Platform token after setting it. Never expose the database volume over HTTP.

Auth0 metadata and challenge details are documented in [OpenAI’s submission guide](https://developers.openai.com/plugins/deploy/submission). The challenge file must be served at the exact `https://<challenge-base-host>/.well-known/openai-apps-challenge` URL shown in Platform and contain only the exact token.

### 4. Verify isolation and the real hosted workflow

- Connect in ChatGPT using the dedicated Auth0 test user. Verify authorization completes, tool discovery lists the real LinkTrail tools, and a protected tool call succeeds. Do not log or paste access tokens.
- Use a fresh workspace created by that authenticated user. Import public research sources through the tools. The local seed database is not a hosted OAuth fixture; the `local-demo` seed owner is intentionally separate from the Auth0-derived identity.
- Check a wrong audience, wrong issuer, wrong scope, expired token, and missing token are rejected. Confirm another Auth0 subject cannot list/read/write the first user’s data. Record only pass/fail, non-secret token claims needed for diagnosis, request IDs, and timestamps.
- Exercise source retrieval, paper viewer rendering, figures/equations, passage selection, editable composer draft, saved-state readback, cancellation, and position restoration inside the actual ChatGPT native panel. Keep native ChatGPT evidence separate from browser harness, local MCP, and tunnel results.
- Restart the app container and confirm the same user can read saved state. Before real users, test a database backup and restore on a separate copy; define retention and deletion procedures. A Docker volume alone is persistence, not a backup.
- Capture one actual native end-to-end demo under one minute and 200 MB; record the native conversation ID. Record real ChatGPT activity and identify the connection used. Keep private-tunnel native proof separate from hosted acceptance.

### 5. Publish public metadata pages and prepare only the Platform draft

ChatGPT Sites can host landing, support, privacy, and terms pages if the owner can publish stable URLs that open anonymously and contain reviewed, truthful content. Site publishing and plugin creation are separate controls; the owner must publish the Site. Sites can also host MCP tools, but this app’s existing Node/Docker service and SQLite persistence are already designed for a separate host, so Sites are used here only for public pages. See [OpenAI’s Sites plugin hosting guide](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites).

- Review [`public-pages-draft.md`](public-pages-draft.md) against the actual host, data flow, storage, retention, deletion, contacts, and identity before publishing it. Do not publish placeholders or promises the implementation does not meet.
- Publish product, support, privacy, and terms pages at stable HTTPS URLs. Test each in a fresh signed-out browser. Supply those exact URLs and the owner-approved developer name through `LINKTRAIL_WEBSITE_URL`, `LINKTRAIL_SUPPORT_URL`, `LINKTRAIL_PRIVACY_URL`, `LINKTRAIL_TERMS_URL`, and `LINKTRAIL_DEVELOPER_NAME` when packaging.
- Once endpoint/auth/pages exist, run `npm run package:plugin -- --check --endpoint "$LINKTRAIL_MCP_URL" --auth-config "$LINKTRAIL_AUTH_CONFIG"`; then create the ZIP using `npm run package:plugin -- --endpoint "$LINKTRAIL_MCP_URL" --auth-config "$LINKTRAIL_AUTH_CONFIG"`. Inspect it with `unzip -l` and confirm it contains only the allowlisted manifest, MCP config, and icon; it must contain no runtime secrets, local URLs, databases, or research records.
- In OpenAI Platform, choose the verified developer identity and upload the ZIP under the intended organization and project. Save the returned **draft** ID and status. In the draft’s MCPs tab, connect the endpoint, serve the exact challenge token if prompted, authorize the OAuth client and confirm the tool scan. Stop before directory review, submission for public review, or publication.

OpenAI references: [submission and domain verification](https://developers.openai.com/plugins/deploy/submission) and [remote server app review](https://developers.openai.com/plugins/deploy/app-review). The public app-review path requires verified developer identity and a publicly hosted MCP server. A private draft upload is a distinct target and does not mean a public listing is approved.

## Readiness ledger

| Check | State | Evidence needed to mark passed |
| --- | --- | --- |
| Compose/Caddy deployment template | Running on DigitalOcean | `docker compose config --quiet`, healthy app and running Caddy verified |
| Persistent empty database | New Docker volume mounted | Authenticated test data survives container restart |
| DNS and HTTPS | Provisional hostname resolves, trusted certificate and `/healthz` 200 verified | Verify Platform domain challenge on the exact host and MCP protected-resource metadata |
| Auth0 runtime verifier | Fixture-tested in repo only | Live issuer/JWKS/audience/scope validation through ChatGPT login |
| OAuth client and callback | Not configured | Platform flow accepts Auth0 client and exact callback; no client secret in ZIP |
| Tool discovery and data isolation | Not tested on hosted endpoint | Authenticated native `tools/list`, negative-token checks, two-subject isolation |
| Domain challenge | No token supplied yet | Exact token returned at the exact HTTPS challenge URL |
| Public metadata pages | Draft copy only | Reviewed pages anonymously reachable at stable HTTPS URLs |
| Plugin draft ZIP | Not generated for real endpoint | Archive validates, contains only allowlisted files, and has no credentials |
| Platform draft | Owner's reference ZIP uploaded | Version 1.0.0 · Draft verified. Remote MCP package and scan pending |
| Private-tunnel native demo and recording | Verified | Demo and recovery IDs in [thread IDs](THREAD-IDS.md), 56.75-second MP4 in the local submission handoff |

## Current blockers

1. The provisional hostname has valid TLS. Platform has yet to verify domain control for it.
2. No isolated Auth0 tenant, API audience, application, callback, or live ChatGPT OAuth flow has been configured. Auth0’s `resource` compatibility must be tested live.
3. The Platform challenge token is unavailable. Enable the reviewed Caddy challenge route when deploying the real MCP configuration.
4. Public page content, support/privacy contacts, publisher identity, and data policies require owner review and actual stable URLs.
5. The remote MCP package is a template until the endpoint, Auth0 and metadata values are ready. The existing local-reference draft has no MCP connection. OpenAI's initial-package rule may require a separate draft for the remote MCP package.
6. Hosted native reading and persistence still require a separate authenticated test. The tracker records private-tunnel native evidence.
