# Development handoff

This document is a generic starting point for contributors. Do not add personal
account details, private URLs, credentials, conversation identifiers, or local
research records to the repository.

## Start here

1. Read the root [README](../README.md) and the relevant architecture notes.
2. Use Node.js 24 or newer and install the lockfile dependencies with `npm ci`.
3. Run `npm run typecheck`, `npm run build`, `npm test`, and
   `npm run package:plugin -- --check` before proposing a change.
4. Keep local databases and deployment credentials outside the repository.

The project is a prototype. Native-host behavior and any hosted deployment
must be verified in the target environment before making release claims.
