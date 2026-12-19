# Hosted deployment checklist

The checked-in Docker and reverse-proxy files are starting templates. A
successful local build does not mean a hosted deployment is available or
production-ready. Keep credentials, database files, private hostnames, and
deployment identifiers in the hosting provider's secret store, not in Git.

## Before deployment

- Choose an owner-controlled HTTPS hostname and an isolated host and database.
- Review resource limits, firewall rules, storage encryption, backups, and
  recovery procedures.
- Configure an identity provider and verify issuer, key set, audience, scope,
  expiration, and account-to-workspace isolation.
- Replace every example value in deployment configuration outside the source
  tree. Do not commit populated `.env` files or OAuth client secrets.
- Review logs and monitoring for accidental collection of tokens, private
  source content, or personal information.

## Validate before connecting a native client

1. Build the container from the reviewed commit and inspect the image contents.
2. Confirm HTTPS, health checks, and the exact externally advertised MCP URL.
3. Test valid, expired, wrong-audience, wrong-scope, and invalid-signature
   credentials.
4. Confirm distinct identities cannot read or change one another's records.
5. Save and retrieve a test record after restarting the service.
6. Verify backup and restore on a separate copy, then verify deletion and
   retention procedures.
7. Test native client discovery and a complete workflow in the target host.

Keep the initial database empty and use synthetic test data. Do not migrate
personal local research records into a demo deployment.

## Before public release

- Publish reviewed product, support, privacy, and terms pages at stable HTTPS
  URLs, with monitored contact channels.
- Make accurate statements about data collected, storage, processors,
  retention, deletion, security controls, and support.
- Verify that the plugin archive contains only approved manifest, MCP
  configuration, and static assets; no secrets, local paths, databases, or
  research records.
- Recheck platform requirements and complete only the review stage the
  publisher intends to enter.

See [the packaging and submission guide](submission-runbook.md) for archive
checks and evidence-handling guidance.
