# Packaging and submission guide

This guide describes a generic release workflow. A successful local package
check does not establish hosted-service readiness or approval by a platform.

## Validate the package

Use the project scripts from the repository root:

```sh
npm ci
npm run typecheck
npm run build
npm test
npm run package:plugin -- --check
```

For a hosted package, supply the deployment endpoint and OAuth metadata through
the supported environment variables or local configuration paths described by
the packaging script. Keep filled configuration files outside Git. Do not put
client secrets, bearer tokens, private database files, local URLs, or user
research records in the ZIP.

Inspect the generated archive before uploading it. Confirm it contains only
the manifest, required MCP configuration, and approved static assets. Verify
that every external URL is controlled by the publisher and available over
HTTPS.

## Hosted-service checks

Before submitting a hosted integration, verify in the target environment:

- TLS, health checks, OAuth issuer and key discovery, audience, scope, and
  expiration validation.
- Two-account data isolation, invalid-token rejection, and authenticated
  persistence after a restart.
- Backup and restore procedures, retention, deletion, logging, and support.
- Public product, support, privacy, and terms pages with reviewed content.
- Any required domain challenge, platform metadata, and developer identity
  checks.

Record evidence privately. Publish only concise results that do not expose
account identifiers, private conversations, deployment details, or user data.
Stop at draft or review states until the publisher chooses to proceed through
the platform's official submission flow.

## Demo integrity

Capture the intended native host, show the action and its observed result, and
label waits or edits. Keep the original capture and private evidence privately.
Do not imply that a local harness proves native-host or hosted behavior.
