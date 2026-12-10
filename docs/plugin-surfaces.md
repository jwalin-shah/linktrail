# Plugin surfaces and delivery

## Local connection

The isolated demo MCP server listens on `127.0.0.1:3484/mcp`. The registered Secure MCP Tunnel runtime connects that server to supported ChatGPT surfaces. On December 10 the runtime returned ready and its local MCP probe was OK. A local Codex client or MCP Inspector can use the loopback URL directly. For ChatGPT, refresh the existing LinkTrail connection in the Business workspace and verify from a new conversation. The test setup holds public demo material under one demo principal. Use authenticated per-user storage for shared or private research.

## Live tool inventory

Two tools can render the app. Most write operations are preview payload options rather than independent model tools. The opt-in public-link import is a separate, scoped write.

| Audience | Responsibility | Tools |
| --- | --- | --- |
| Model and app | Discover and reopen work | `research_list_workspaces`, `research_get_workspace`, `research_open_workspace` |
| Model and app | Retrieve indexed evidence | `research_get_source`, `research_list_source_links`, `research_search`, `research_get_passage`, `research_connections` |
| Model and app | Retrieve progress and prepare a proposed change | `research_resume_reading`, `research_preview_write`, `research_preview_conversation_brief` |
| Model and app | Add requested public URLs to a workspace that opted in | `research_import_public_sources` |
| App | Load PDF/figure bytes and manage approved or opt-in actions | `research_get_reader_asset`, `research_commit_write`, `research_cancel_write`, `research_set_reading` |
| App | Reopen or refresh pending changes, manage import consent, and detect workspace updates | `research_list_write_previews`, `research_refresh_write_preview`, `research_set_public_import_policy`, `research_get_workspace_version` |
| App | Set the account's public-import default for new workspaces | `research_set_public_import_default` |
| Host/app | Search saved workspace and source resources for composer mentions | `search_mentions` |

`research_open_workspace` can open Read, Briefs, Interview Prep, Studio or Reviews. `research_preview_write` renders the inline review card for chat-started proposals. The Briefs view’s **Summarize and save** action uses the data-only `research_preview_conversation_brief`. The mounted app applies only the preview matching the active workspace and the exact request ID created by the click. The server verifies submitted source anchors. Chat-started proposals and failed saves remain reviewable. Sidebar/thread entrypoints and composer mentions are declared. ChatGPT controls when its surface appears. The private asset loader returns chunks to the reader and has no widget template. Opt-in public imports add only to existing workspaces and deduplicate by canonical URL. ChatGPT's host permission prompts are separate.

## Events and Dots

The live server does not advertise an Events capability. A first implementation can use one company or research feed chosen by the user and a role or topic filter. ChatGPT would list and subscribe to supported events through authenticated MCP. LinkTrail would verify the callback, monitor the approved feed, and send signed events for matching new posts using stable IDs. A Dot could fetch the public posting, explain its relevance to the workspace objective and prepare a source proposal. Current automatic imports apply to in-chat requests, with separate consent from any future monitoring.

Verify one event delivery, deduplication on retry, denied cross-user access, unsubscribe, and an actual Dot conversation with an independently reopened proposal. Keep synthetic event rehearsals separate from native delivery. See [OpenAI MCP Events](https://developers.openai.com/plugins/build/mcp-events).

## Submission

ChatGPT Sites is an optional hosting route for an MCP-backed plugin. The supplied event guide describes a Cerebral Valley entry with team roster, one-minute recording and project chat IDs. It says public Plugin Directory review is optional. The previously inspected event form was tracked as requiring a successful private Platform draft and a recording under 200 MB. Recheck the signed-in form before final submission. The remote Platform draft ZIP requires a stable public HTTPS MCP URL and matching authentication. The local tunnel is the private demo connection. See the [submission runbook](submission-runbook.md), [Sites hosting guide](https://help.openai.com/en/articles/20001547-hosting-a-plugin-with-chatgpt-sites) and [remote plugin upload requirements](https://developers.openai.com/plugins/deploy/submission).
