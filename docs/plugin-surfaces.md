# Plugin surfaces and verification boundaries

LinkTrail can be exercised through several different surfaces. Record which
surface produced each result; success in one does not prove behavior in
another.

| Surface | What it can establish | What it does not establish |
| --- | --- | --- |
| Unit and integration tests | Local contracts, parsing, storage, and tool behavior covered by tests | Native host rendering or a deployed service |
| Browser harness | MCP App bridge behavior under the harness | Host-specific discovery, permissions, or client UI |
| Local MCP client or inspector | Local endpoint reachability and protocol responses | Public network reachability, production authentication, or native UX |
| Native ChatGPT client | Behavior for the tested client, account configuration, and build | Other clients, accounts, or a hosted deployment |
| Hosted integration | The endpoint and identity setup actually exercised | Public directory approval or untested account isolation |

The public-source reader and optional native extension capabilities are
separate integration layers. A selected passage should not be sent until the
user chooses an action that explicitly uses it. Verify host capabilities and
permission prompts in the target client instead of inferring them from a
successful local test.

Use an isolated test identity and synthetic data for shared deployments. Keep
access tokens, tunnel credentials, endpoint hostnames, account identifiers,
conversation links, and raw receipts out of the repository.
