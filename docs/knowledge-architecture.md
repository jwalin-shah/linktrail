# LinkTrail knowledge architecture

LinkTrail helps people pick up an objective where they left off, reuse evidence across objectives, and see what understanding they have demonstrated. The paper reader is where a reader can inspect evidence and turn it into a question, claim, or practice prompt without losing their place. LinkTrail owns this knowledge and learning history. LifeOps can consume selected findings through an explicit handoff and remains responsible for execution and authorization.

## Shared library and objective views

Use a library scoped to an authenticated principal. Link each source to any number of objectives and preserve objective-specific relevance and notes on those links. Reuse sources only within the same permission boundary. Research and Learning are the first views over these objects. A Project or Interview view can later select and arrange the same records.

| Object | Identity and relationships |
| --- | --- |
| Objective | Stable ID, owner, goal and status. Links to many sources, questions and experiments. |
| Source, version, passage | Provider and stable resource ID within a permission boundary. Versions preserve revision and retrieval provenance. Passages point to a version and an exact page or section anchor. |
| Entity and concept | Stable IDs and aliases. Typed relationships to one another, objectives, and supporting passages. |
| Claim, hypothesis, question | Claims cite versioned evidence and can record contradictions. Hypotheses remain explicitly untested until evaluated. Questions can point to an objective, concept or passage. |
| Experiment and artifact | Experiments link hypotheses, method and results. Artifacts such as comparisons cite the records and versions that produced them. |
| Learning record | Opt-in observation tied to a concept, task and answer or feedback when available. Preserve corrections and support inspection, export and deletion. |
| Event and subscription | Provider event ID, timestamp, provenance, authorization, processing status and relevance rule. Subscriptions bind an authorized event scope to an objective. |

Start migration by adding objective-to-source links while preserving existing workspace, revision and passage IDs. Review potential duplicates within each principal and permission boundary before merging. Test old saved anchors and reopening before changing the default view.

## Integration and learning

First test connector orchestration in ChatGPT with a single explicitly authorized resource. A provider-neutral adapter should describe provider ID, resource ID, revision, original URL, allowed excerpt, access scope and retrieval provenance. Store only fields that the provider and user permit. Label a reference or user-supplied excerpt as such. Another plugin's connection grants LinkTrail no access token. Direct provider sync is a later decision based on the verified workflow and must account for consent, revocation and stale cached material.

Show reading activity and uncertainty separately from evidence of understanding. A practice attempt records the actual answer and feedback. An application exercise records performance on a new task. Recommendations should cite those observations and let the user correct or delete them. Time and opens alone measure activity.

Treat events as a separate feasibility track. Establish a subscription and principal, authenticate the delivery, deduplicate by provider and event ID, reject invalid replay, match authorized events to objectives, and persist a proposal with source provenance. Verify permission revocation and retry behavior before enabling ongoing delivery. Prove event receipt, actual Dot execution and LinkTrail readback independently. A simulated event proves only the steps exercised by the simulation.

## Capability matrix

| Capability | Evidence available | Acceptance test |
| --- | --- | --- |
| MCP discovery and workspace continuity | Local Codex tool calls and backend tests | Open the same objective in a fresh ChatGPT conversation and restore the saved source, version and position. |
| Original paper and reader interaction | PDF and browser harnesses | In ChatGPT, display original diagrams and equations, select text, replace or clear context, edit the draft, and verify the answer cites the correct page. |
| Thread and global entrypoints, composer mentions | Declared in the current implementation. Native evidence pending. | Open the same workspace through each supported surface and verify navigation and context. |
| File entrypoints, deep links, forms and settings | Proposed exploration | Verify each supported surface against the same authorized workspace and exact source version. |
| Cross-workspace evidence and approved saves | Local tests distinguish evidence, suggestions and hypotheses | Save one approved comparison, reopen through an independent read, and follow its evidence to the source. |
| Shared library and objective views | Proposed. Current source storage is workspace-scoped. | Link one versioned source to two objectives and verify a second principal cannot access it. |
| Connector handoff | Proposed | Retrieve one owner-authorized external resource in ChatGPT, register just the permitted reference or excerpt, and verify provenance and durable readback. |
| Adaptive learning | Saved practice and opt-in reading exist locally. Assessment lifecycle is proposed. | Record an actual practice answer, trace a recommendation to its evidence, then correct, export and delete the record. |
| MCP Events and Dots | Feasibility unverified | Verify authorized delivery, deduplication, native Dot execution, proposal readback and revocation with one controlled event. |
| Hosted submission | Pending | Confirm authenticated HTTPS and user isolation, upload the reviewed ZIP, and record the accepted draft ID. |

Measure continuity by whether a returning user can resume without reconstructing context, and usability by how many steps that takes. Measure research quality through source traceability, reuse through evidence carried to a second objective, learning through performance on a new problem, proactivity through useful verified updates, and trust through inspection, correction and deletion.

Protect the submission candidate. First verify native installation, reader-to-conversation context and persistent approved saves, then secure the Platform draft. After those gates, favor one connector-to-LinkTrail slice over simultaneous provider sync or event work. Use Dots only after checking current official support and validating each step in the event lifecycle.

## Adaptive Studio and native host tests

Use a small set of reviewed renderers driven by validated data. Start with a synthetic execution trace and a source-backed comparison. A trace records its assumptions, steps, branches, and synthetic provenance. Actual telemetry requires a separate provenance field and import path. A learning attempt can pause before a trace branch, record the user's prediction and reasoning, then reveal the illustrative result. Preserve hypotheses and measured outcomes separately.

An expanded Desktop app can investigate bounded commands through WebMCP using `document.modelContext`. Start with reading the current view and navigating to an existing passage by ID. Then test focusing a saved artifact or changing a trace step. Keep these actions local to the view, honor a user-pinned view, and route persistence through the existing approved-write flow. ChatGPT remains the conversation surface. An in-app question control can offer an editable draft through the documented message extension. Reusable views and persistent artifact IDs let this work even on surfaces without WebMCP.

Use a fresh Desktop chat to verify global and thread entrypoints, fullscreen, source mentions, editable prompts in active and new chats, and replacing or clearing model context. Verify a public PDF first, with page/version and reopen checks. Then verify one WebMCP action against an already-open reader and test pinning. Test custom file opening, live trace manipulation and standalone artifact mentions only when their implementations exist. Capture the host, build, actual observed behavior and chat ID for each native pass. The official [extensions specification](https://github.com/openai/mcp-extensions/blob/main/docs/spec.md) describes Desktop and Work web support separately.
