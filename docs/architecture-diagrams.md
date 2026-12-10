# LinkTrail architecture diagrams

These diagrams distinguish the checked-in local implementation from the proposed product architecture. They are design artifacts, not proof that the described ChatGPT host behavior, hosted deployment, connector handoff, Events or Dot workflow has passed.

## Current local implementation

The diagram reflects the local Node MCP server, SQLite store, retrieval path, and MCP App reader. Local tests and emulated-host browser checks pass. Native ChatGPT installation and PDF sandbox rendering remain unverified.

```mermaid
flowchart LR
  subgraph Host["ChatGPT host — native verification pending"]
    Model["ChatGPT reasoning"]
    App["MCP App reader<br/>thread and global entrypoints declared"]
    Composer["Composer context<br/>selection and editable draft in harness"]
  end

  subgraph Local["Local LinkTrail process"]
    Tunnel["Secure MCP Tunnel runtime<br/>running; ChatGPT discovery unverified"]
    MCP["Node MCP server<br/>tool schemas and auth"]
    Retrieval["Public source retrieval<br/>HTML and bounded PDF indexing"]
    Reader["Reader asset endpoint<br/>versioned PDF and sanitized figures"]
    Store[("SQLite<br/>workspaces, source versions,<br/>evidence, questions, reading state")]
  end

  Public["Authorized public URLs"]
  Model <-->|"MCP requests and results"| Tunnel
  Tunnel <--> MCP
  MCP --> Retrieval
  Retrieval --> Public
  Retrieval --> Store
  MCP <--> Store
  App <-->|"MCP App bridge"| MCP
  App --> Reader
  Reader --> Store
  App <-->|"selection/context bridge"| Composer
```

## Proposed objective-oriented knowledge environment

This is the target direction. Shared, principal-scoped knowledge with multiple objective views, persistent artifacts, optional learning records, authorized source adapters, and a separately gated event pipeline are proposed. The current implementation still stores sources within workspaces.

```mermaid
flowchart LR
  subgraph Inputs["Authorized information sources"]
    Web["Web and papers"]
    Drive["Drive connector<br/>handoff to verify"]
    Mail["Gmail connector<br/>handoff to verify"]
    GitHub["GitHub connector<br/>handoff to verify"]
    Events["Provider events<br/>future subscription"]
  end

  subgraph ChatGPT["ChatGPT native surfaces"]
    Reason["ChatGPT reasoning"]
    Panel["Reader and adaptive Studio"]
    Composer["Composer, mentions,<br/>editable contextual prompts"]
    Dot["Dot execution<br/>future; support unverified"]
  end

  subgraph LinkTrail["LinkTrail — authenticated principal boundary"]
    Adapter["Source adapters<br/>authorized references and excerpts"]
    Library[("Shared knowledge library")]
    Objectives["Objective views<br/>Research · Learning · Project · Interview"]
    Objects["Versioned sources · passages<br/>entities · concepts · claims · questions"]
    Artifacts["Persistent artifacts<br/>comparisons · diagrams · synthetic traces"]
    Learning["Opt-in learning records<br/>answers · feedback · applications"]
    EventGate["Event validation and deduplication<br/>authorization · provenance · replay protection"]
    Proposals["Reviewable objective updates"]
  end

  Web --> Adapter
  Drive -. "explicitly authorized handoff" .-> Adapter
  Mail -. "explicitly authorized handoff" .-> Adapter
  GitHub -. "explicitly authorized handoff" .-> Adapter
  Adapter --> Library
  Library <--> Objectives
  Library --> Objects
  Library --> Artifacts
  Library --> Learning
  Reason <--> Panel
  Reason <--> Composer
  Panel <--> Library
  Composer --> Library
  Events -. "separate event delivery" .-> EventGate
  EventGate --> Objectives
  Objectives --> Proposals
  Proposals --> Library
  Dot -. "native execution path to verify" .-> Proposals
```

Solid paths describe a proposed in-product flow. Dotted paths require additional provider authorization or platform capability verification. Connector credentials remain with the connected provider and are not inherited by LinkTrail.

## Event processing and trust boundaries

An incoming event is untrusted input until its signature, subscription, principal and replay status are checked. Even after validation, matching an objective should create a reviewable proposal. A synthetic event can exercise LinkTrail processing, but it cannot prove native event delivery or Dot execution.

```mermaid
sequenceDiagram
  participant Provider as Authorized source or test event
  participant Gate as LinkTrail event gate
  participant Store as Principal-scoped knowledge store
  participant ChatGPT as ChatGPT reasoning
  participant Dot as Dot (optional, unverified)
  participant User as User

  Provider->>Gate: Event ID, time, source reference, payload
  Gate->>Gate: Verify signature, subscription, scope, replay and dedupe
  alt Authentication or permission invalid
    Gate-->>Provider: Reject and record safe failure
  else Valid event
    Gate->>Store: Resolve principal and authorized objective scope
    Store-->>Gate: Relevant objective and versioned evidence
    Gate->>ChatGPT: Bounded event context and provenance
    opt Native Dot path is supported and authorized
      ChatGPT->>Dot: Reason over scoped event context
      Dot-->>Gate: Suggested update with provenance
    end
    ChatGPT-->>Gate: Proposed research or practice update
    Gate->>Store: Save proposal with idempotency key
    Store-->>Gate: Persistent proposal ID
    Gate-->>User: Present proposal for review
    User->>Gate: Approve, edit or dismiss
    Gate->>Store: Apply only approved change
    Store-->>User: Independent readback with source lineage
  end
```

## Adaptive Studio sketch

The conversation remains in ChatGPT. LinkTrail changes the adjacent view through bounded, typed artifacts and view state. The trace below is synthetic teaching data and must be labeled as such.

```text
┌──────────────────────────────────────┬──────────────────────────────────────────┐
│ ChatGPT conversation                 │ LinkTrail Studio                          │
│                                      │                                          │
│ “What happens if the grasp fails?”   │ XDOF objective · Synthetic trace         │
│                                      │                                          │
│ [Ask about selected evidence]         │ Step 3 of 6 · Object slips                │
│                                      │                                          │
│ Editable question draft              │ Predict next action                       │
│ “How does verification detect…”       │ [Robot retries] [Policy continues]        │
│                                      │                                          │
│                                      │ Open-loop       With verification         │
│                                      │ Continues       Checks object state        │
│                                      │                                          │
│                                      │ Evidence · assumptions · reset · save    │
└──────────────────────────────────────┴──────────────────────────────────────────┘
```

For the first implementation, render a fixed, validated trace schema with step navigation, a prediction prompt, and a comparison between two illustrative policies. Preserve the prediction and feedback as learning records only after explicit user action. A “pinned view” control should stop automatic view changes until the user resumes them.

## Verification status

| Path | Status |
| --- | --- |
| Local MCP calls, retrieval, persistence and approval flow | Locally tested |
| PDF.js pages, figures, selectable text and fallback | Browser harness tested |
| Native ChatGPT tunnel discovery and app installation | Not verified |
| Native PDF rendering, composer context and position restore | Not verified |
| Shared source library across multiple objectives | Proposed |
| Cross-plugin source handoff | Proposed; permission and transfer behavior unverified |
| Authenticated event delivery, native MCP Events and Dot execution | Not verified |
| Hosted OAuth deployment and Platform draft | Not verified |
