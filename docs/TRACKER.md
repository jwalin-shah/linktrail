# Project status

LinkTrail is a prototype research reader for ChatGPT. This page summarizes
project-level behavior and release work without storing private test receipts
or account-specific operational notes.

## Implemented in the prototype

- Import public web pages and eligible PDFs into a local workspace.
- Keep source revisions and passage provenance available while reading.
- Search saved sources and stage user-approved notes or questions.
- Read selected paper passages in an MCP App panel and request contextual
  actions from the host when it supports them.
- Persist local work in SQLite and scope records by authenticated identity when
  authentication is configured.
- Package the plugin manifest and UI assets using an explicit file allowlist.

See [knowledge architecture](knowledge-architecture.md),
[plugin surfaces](plugin-surfaces.md), and [native evaluation](native-evaluation.md)
for design and verification details.

## Release work remaining

- Verify a supported hosted deployment, authentication flow, persistence,
  backup, restore, and deletion behavior.
- Review and publish accurate product, support, privacy, and terms pages with
  working contact channels.
- Decide and document data retention, incident handling, and support processes.
- Verify installation and end-to-end behavior in each intended native host.
- Select a license for LinkTrail itself and review all bundled dependencies and
  source material before redistributing a package.
- Recheck the release package for local paths, private references, credentials,
  and user data.

Keep native test receipts and conversation links in a private evidence store;
publish only summaries that have been reviewed for sensitive information.
