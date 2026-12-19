import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { makeServer } from "../server/register.js";
import { Store } from "../server/store.js";
import { interviewBriefSchema, ResearchError } from "../server/contracts.js";
import type { RetrievedSource } from "../server/retrieval.js";

const owner = "interview-reader";
const firstUrl = "https://linktrail-source.example/first";
const secondUrl = "https://linktrail-source.example/second";
const sample = "The robot checks   its state after completion.\nA reviewer verifies the outcome.";

function fixture(url: string, version = "rev-1"): RetrievedSource {
  return {
    originalUrl: url, canonicalUrl: url, type: "web", title: url === firstUrl ? "Evaluation design" : "Failure recovery",
    status: "retrieved", retrievedAt: "2026-12-10T18:45:00.000Z", version,
    sections: [
      { id: "intro", heading: "Independent verification", anchor: "verification", text: sample, html: `<p>${sample}</p>` },
      { id: "limits", heading: "Limitations", anchor: "limits", text: "Synthetic examples are not measured robot behavior.", html: "<p>Synthetic examples are not measured robot behavior.</p>" },
    ],
    links: [],
  };
}

async function createWorkspace(store: Store, principal = owner) {
  return (await store.commit(principal, store.preview(principal, {
    operation: "create_workspace", payload: { title: "Robotics interview", objective: "Explain evaluation and failure recovery." },
  }).token)).workspaceId;
}

async function importSource(store: Store, workspaceId: string, url = firstUrl) {
  return (await store.commit(owner, store.preview(owner, {
    workspaceId, operation: "import_source", payload: { url },
  }).token));
}

const dimensions = [
  "problem_framing", "architecture_dataflow", "decisions_tradeoffs",
  "failure_reasoning", "evidence_ownership", "remediation",
];

test("prepareInterviewBrief emits deterministic, hashed interview_session.v1 evidence without writes", async () => {
  let retrievals = 0;
  const store = new Store(":memory:", async (url) => {
    retrievals++;
    return fixture(url, url === secondUrl ? "rev-2" : "rev-1");
  });
  try {
    const workspaceId = await createWorkspace(store);
    const { sourceId } = await importSource(store, workspaceId);
    assert.ok(sourceId);
    const { sourceId: secondSourceId } = await importSource(store, workspaceId, secondUrl);
    assert.ok(secondSourceId);
    const before = store.snapshot(owner, workspaceId);
    const beforeRetrievals = retrievals;

    const brief = store.prepareInterviewBrief(owner, workspaceId, [sourceId]);
    assert.deepEqual(interviewBriefSchema.parse(brief), brief);
    assert.deepEqual(store.prepareInterviewBrief(owner, workspaceId, [sourceId]), brief);
    assert.equal(brief.schema_version, "linktrail.interview_session.v1");
    assert.match(brief.session_id, /^interview-[0-9a-f]{64}$/);
    assert.equal(brief.workspace_id, workspaceId);
    assert.deepEqual(brief.interview_rubric.map(({ dimension }) => dimension), dimensions);

    assert.equal(brief.source_refs.length, 1);
    const [sourceRef] = brief.source_refs;
    assert.equal(sourceRef.source_id, sourceId);
    assert.equal(sourceRef.revision, "rev-1");
    const storedRevision = store.db.prepare("SELECT data FROM revision WHERE sourceId=? AND version=?").get(sourceId, "rev-1");
    assert.equal(sourceRef.sha256, createHash("sha256").update(String(storedRevision?.data)).digest("hex"));
    assert.equal(sourceRef.passages[0].passage, sample.replace(/\s+/g, " ").trim());
    assert.equal(sourceRef.passages[0].sha256,
      createHash("sha256").update(sourceRef.passages[0].passage).digest("hex"));
    assert.equal(sourceRef.passages[0].section_id, "intro");
    assert.equal(sourceRef.passages[0].anchor, "verification");
    assert.equal(store.passage(owner, {
      workspaceId, sourceId, version: sourceRef.revision,
      sectionId: sourceRef.passages[0].section_id, passage: sourceRef.passages[0].passage,
    }).passage, sourceRef.passages[0].passage);

    const postmortemTypes = Object.fromEntries(brief.failure_postmortem.fields.map(({ name, type }) => [name, type]));
    assert.equal(postmortemTypes.root_cause, "string");
    assert.equal(postmortemTypes.timeline, "string[]");
    assert.equal(postmortemTypes.evidence_refs, "source_ref[]");
    assert.equal(postmortemTypes.rubric_gaps, "rubric_dimension[]");
    const handoff = brief.learning_os_drill_handoff;
    assert.equal(handoff.target, "Learning OS");
    assert.equal(handoff.runtime, "WASI");
    assert.equal(handoff.bridge, "ChatGPT");
    assert.deepEqual(handoff.source_ref_ids, [`${sourceId}@rev-1`]);
    assert.deepEqual(handoff.drills.map(({ drill_id }) => drill_id), ["evidence-dataflow", "failure-remediation"]);
    assert.ok(handoff.drills.every((drill) => drill.task.length > 0 && drill.expected_artifacts.length > 0));
    assert.deepEqual(handoff.lifeops_checkpoints.map(({ after_drill_id }) => after_drill_id),
      handoff.drills.map(({ drill_id }) => drill_id));

    const selected = store.prepareInterviewBrief(owner, workspaceId, [secondSourceId]);
    assert.deepEqual(selected.source_refs.map(({ source_id }) => source_id), [secondSourceId]);
    assert.notEqual(selected.session_id, brief.session_id);
    assert.deepEqual(store.snapshot(owner, workspaceId), before);
    assert.equal(store.listPreviews(owner, 0).total, 0);
    assert.equal(retrievals, beforeRetrievals);
    assert.throws(() => store.prepareInterviewBrief(owner, workspaceId, ["missing"]),
      (error) => error instanceof ResearchError && error.code === "NOT_FOUND");
    assert.throws(() => store.prepareInterviewBrief("another-owner", workspaceId),
      (error) => error instanceof ResearchError && error.code === "NOT_FOUND");
  } finally {
    store.db.close();
  }
});

test("prepare_interview_brief is discoverable as a read-only MCP tool and preserves workspace state", async () => {
  const store = new Store(":memory:", async (url) => fixture(url));
  const app = toNodeHandler(createMcpHandler(() => makeServer(store, owner)));
  const server = createServer((req, res) => { void app(req, res); });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const client = new Client({ name: "LinkTrail interview brief test", version: "1" });
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, undefined, JSON.stringify(result.content));
    return result.structuredContent as Record<string, any>;
  };
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${address.port}/mcp`)));
    const { tools } = await client.listTools();
    const tool = tools.find(({ name }) => name === "prepare_interview_brief");
    assert.ok(tool);
    assert.equal(tool.annotations?.readOnlyHint, true);
    assert.equal(tool.annotations?.destructiveHint, false);
    assert.equal(tool.annotations?.openWorldHint, false);
    assert.equal(tool.annotations?.idempotentHint, true);
    assert.equal(tool._meta, undefined);

    const created = await call("research_preview_write", {
      operation: "create_workspace", payload: { title: "Interview MCP", objective: "Use auditable evidence." },
    });
    const committed = await call("research_commit_write", { token: created.token });
    const workspaceId = committed.workspaceId as string;
    const imported = await call("research_preview_write", {
      workspaceId, operation: "import_source", payload: { url: firstUrl },
    });
    const source = await call("research_commit_write", { token: imported.token });
    const before = await call("research_get_workspace", { workspaceId });

    const brief = interviewBriefSchema.parse(await call("prepare_interview_brief", {
      workspaceId, sourceIds: [source.sourceId],
    }));
    assert.equal(brief.workspace_id, workspaceId);
    assert.equal(brief.source_refs[0].revision, source.version);
    assert.deepEqual(brief.interview_rubric.map(({ dimension }) => dimension), dimensions);
    assert.deepEqual(await call("research_get_workspace", { workspaceId }), before);
    assert.equal((await call("research_list_write_previews", { offset: 0 })).total, 0);

    const tooMany = await client.callTool({ name: "prepare_interview_brief", arguments: {
      workspaceId, sourceIds: ["1", "2", "3", "4", "5", "6"],
    } });
    assert.equal(tooMany.isError, true);
  } finally {
    await client.close();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    store.db.close();
  }
});
