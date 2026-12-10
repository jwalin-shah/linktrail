# LinkTrail submission copy

## Project description

LinkTrail is a reading and research workspace built for ChatGPT. It keeps the original source, the question that started the investigation, and earlier research within reach while you read. In the demo, a robotics engineer opens Robocurve’s job posting, follows its original link to RoboHarm, and selects the passage that describes how reviewers score robot runs. Earlier XDOF research brings a different evaluation result into focus. Together, the articles motivate a question about independently checking task completion and testing recovery. LinkTrail keeps the supporting passages with that question so the engineer can resume the investigation or turn it into interview practice.

Codex helped us implement the source reader, tool contracts, data persistence and verification checks. ChatGPT provides the conversation where the user can ask for an explanation, compare evidence, or work through a practice question.

## Plugin and MCP features

LinkTrail registers a native ChatGPT conversation-panel entrypoint and an MCP App reader resource. Typed MCP tools list and open saved workspaces, retrieve public sources and versioned passages, expose the origin passage of each link, and search prior research. Write tools preview a change before confirmation in the reader and check its version when committing. A local SQLite database preserves sources, research notes, and opt-in reading positions.

The reader attaches bounded selection context through `ui/update-model-context` and requests an editable ChatGPT draft through `ui/message` when the host advertises the OpenAI extension. Selecting text alone never sends a message. In the Robocurve and XDOF comparison, each evidence item carries the source URL and passage anchors, and a proposed experiment is labeled as a hypothesis.

## Developer feedback

The official MCP Extensions SDK and Bits & Bolts example made it possible to map a conversation panel, tool registration and model context to the same app. We used the MCP Apps bridge and reserved host-specific behavior for ChatGPT extensions. The gap between private tunnel testing and a Platform draft is a deployment hurdle for a short event. We would benefit from a preflight that checks a chosen developer identity, workspace association and draft-upload permission before packaging, plus a readiness check that identifies which native extension capabilities a given ChatGPT client will advertise. We would also benefit from clearly differentiated documentation for a private hackathon draft and a public Directory review.

## Verification before pasting

Check the latest verification matrix and the actual demo recording. The feature field above describes the implemented interfaces. It makes no claim that a native ChatGPT test, hosted deployment, draft upload, or recording passed. Use the field names, exact verified IDs, package state, and candidate specialties in the [submission runbook](submission-runbook.md).
