# Hosted release checklist

This checklist is for a DigitalOcean deployment of the existing Node server. It is a preparation guide, not evidence that anything has been provisioned or deployed. The current Dockerfile runs the MCP server and expects persistent `/data`. The project has no confirmed live OAuth provider, production domain, backup policy, or support contact.

## 1. Hosting and DNS

- [ ] Confirm the DigitalOcean account, project, billing owner, available credits, and deployment region.
- [ ] Choose a stable domain or subdomain and record who controls its DNS. Verify the domain through the DNS provider before exposing the service.
- [ ] Provision a host that runs the included Node 24 container and has enough disk for the SQLite database and bounded source assets. Do not put user databases in the container's ephemeral layer.
- [ ] Attach persistent storage at `/data`. Confirm ownership permits the container's non-root `node` user to read and write it.
- [ ] Restrict inbound access to the required web ports. Keep SSH limited to the owner's administration addresses and keys. Do not expose the SQLite file or container management socket.
- [ ] Configure HTTPS for the chosen host and forward `/mcp` and the protected-resource metadata route to the application. Preserve the external `Host` header because the server validates it.
- [ ] Add a deployment health check for `/healthz`. Confirm a restart keeps the same database and saved state.
- [ ] Document database backup, restore, retention, and deletion before accepting real user research.

## 2. Authentication and user isolation

`server/auth.ts` verifies bearer JWTs using a configured issuer and JWKS URL. It checks the exact resource audience, expiry, required claims, and `linktrail` scope, then derives the storage owner from issuer and subject. Hosted OAuth was tested with a signed fixture only. The application does not implement a login page, authorization server, token endpoint, or dynamic client registration.

- [ ] Select an OAuth identity provider that ChatGPT custom MCP supports. Confirm its authorization-server metadata, JWKS, token audience, scope, and client registration mode with the provider.
- [ ] Configure the provider so issued access tokens have `iss`, `sub`, `iat`, `exp`, the exact public MCP resource as audience, and the configured scope.
- [ ] Set `LINKTRAIL_OAUTH` in the deployment secret manager with `issuer`, `jwksUrl`, `resource` set to the exact `https://<host>/mcp` URL, and `scope` if it differs from `linktrail`. Do not put secrets in the image, repo, ZIP, or command history.
- [ ] Configure ChatGPT with the provider's actual authorization, token, and registration endpoints and its supported client mode. The plugin package needs the public OAuth config through `--auth-config`.
- [ ] Test an authorized request and missing, expired, wrong-audience, wrong-scope, and wrong-issuer tokens.
- [ ] Use two separate test subjects. Confirm each can only list, read, search, and mutate their own records. Confirm revoked or removed access stops working.
- [ ] Confirm write previews require confirmation and that cancellation, retries, and authorization checks still hold on the hosted service.

Do not run the hosted service without authentication against anything except isolated public demo fixtures. The local no-auth demo identity is not a production account boundary.

## 3. Hosted application checks

- [ ] Build and run the existing image. Confirm `/healthz`, OAuth metadata, and MCP `initialize` work through the public HTTPS host.
- [ ] Run MCP Inspector `tools/list`. Save the output and note the remaining OpenAI extension-generated schema warning.
- [ ] Run one authenticated end-to-end flow using public research content: list workspaces, retrieve a paper, read a passage, preview and approve a save, read it back, restart the container, and read it back again.
- [ ] Confirm PDF bytes and figure assets are served from the authenticated reader tools and remain bound to their source version.
- [ ] Confirm an unsupported or oversized PDF falls back to the original source and extracted text where available.
- [ ] Open the deployed app in ChatGPT. Verify the native panel, original PDF figures and equations, passage selection, editable composer draft, cancellation, composer mentions, sidebar access, and position restoration.
- [ ] Record native test conversation ID and a sub-60-second recording under 200 MB. Do not use browser-harness footage as native proof.

## 4. Public listing pages and package

The plugin manifest needs real HTTPS values for website, support, privacy and terms metadata. The package script accepts these environment variables: `LINKTRAIL_WEBSITE_URL`, `LINKTRAIL_SUPPORT_URL`, `LINKTRAIL_PRIVACY_URL`, `LINKTRAIL_TERMS_URL`, and `LINKTRAIL_DEVELOPER_NAME`. Draft wording is in [public page drafts](public-pages-draft.md). These drafts must be reviewed and served at working URLs before packaging.

- [ ] Owner confirms the publisher identity and public developer name.
- [ ] Choose a monitored support contact and a privacy contact. Do not publish placeholder email addresses.
- [ ] Confirm the service operator, data retention, backup, deletion, hosting region, and subprocessors. Update the draft privacy page to match actual production configuration.
- [ ] Publish a product page, support page, privacy notice, and terms at stable HTTPS URLs. Test each anonymously in a fresh browser.
- [ ] Determine whether Platform requests domain verification for the selected draft or later public directory review. Complete any shown verification in the owner's account.
- [ ] Run `npm run package:plugin -- --check` and resolve all validation findings.
- [ ] Produce a real archive with the HTTPS endpoint and OAuth configuration using `npm run package:plugin -- --endpoint "$LINKTRAIL_MCP_URL" --auth-config "$LINKTRAIL_AUTH_CONFIG"`.
- [ ] Inspect the archive contents. Confirm it includes no credentials, databases, research records, or local-only URLs.
- [ ] Upload as a draft in the intended Platform organization and project. Record the exact draft ID and displayed state. Stop before public directory publication or final hackathon submission unless the owner separately approves.

## Current blockers

1. No production host, persistent volume, or stable domain is configured.
2. No live OAuth issuer is configured. The JWT verifier has only fixture-based hosted-auth tests, and the ChatGPT authorization flow has not been exercised.
3. The four public metadata URLs and publisher identity are not supplied. Draft pages exist only as proposed copy until reviewed and hosted.
4. No production retention, backup, deletion, support, or privacy contact details have been confirmed.
5. The Platform identity and actual upload acceptance remain owner-side checks.
6. Native rendering and a native demo conversation have not been verified.
