import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { APP_URI, makeServer } from "../server/register.js";
import { Store } from "../server/store.js";
import { EMBER, JOBCURVE } from "../server/connections.js";

test("model-initiated write preview opens the review app without committing", async () => {
  const store = new Store(":memory:");
  const app = toNodeHandler(createMcpHandler(() => makeServer(store, "test")));
  const server = createServer((req, res) => { void app(req, res); });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const client = new Client({ name: "LinkTrail preview test", version: "1" });

  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${address.port}/mcp`)));
    const { tools } = await client.listTools();
    const previewTool = tools.find(({ name }) => name === "research_preview_write");
    const briefPreviewTool = tools.find(({ name }) => name === "research_preview_conversation_brief");
    const commitTool = tools.find(({ name }) => name === "research_commit_write");
    const assetTool = tools.find(({ name }) => name === "research_get_reader_asset");
    const previewMetadata = previewTool?._meta as {
      ui?: { resourceUri?: string };
      "openai/outputTemplate"?: string;
    } | undefined;
    const commitMetadata = commitTool?._meta as { ui?: { visibility?: string[] } } | undefined;
    assert.equal(previewMetadata?.ui?.resourceUri, APP_URI);
    assert.equal(previewMetadata?.["openai/outputTemplate"], APP_URI);
    assert.equal(previewTool?.annotations?.readOnlyHint, false);
    assert.ok(briefPreviewTool);
    assert.equal(briefPreviewTool?._meta?.["openai/outputTemplate"], undefined);
    assert.equal((briefPreviewTool?._meta as { ui?: unknown } | undefined)?.ui, undefined);
    assert.equal(briefPreviewTool?.annotations?.readOnlyHint, false);
    assert.deepEqual(commitMetadata?.ui?.visibility, ["app"]);
    assert.deepEqual(assetTool?._meta?.ui, { visibility: ["app"] });
    assert.equal(assetTool?._meta?.["openai/outputTemplate"], undefined);

    const interview = await client.callTool({ name: "research_open_workspace", arguments: { view: "interview" } });
    const interviewData = interview.structuredContent as { openView?: string };
    assert.equal(interviewData.openView, "interview");

    const preview = await client.callTool({
      name: "research_preview_write",
      arguments: { operation: "create_workspace", payload: { title: "Review before save" } },
    });
    assert.equal(preview.isError, undefined);
    const previewData = preview.structuredContent as { token?: string; summary?: string };
    assert.equal(typeof previewData.token, "string");
    assert.equal(previewData.summary, "Create “Review before save”");
    assert.equal(store.list("test").length, 0);

    const workspacePreview = await client.callTool({
      name: "research_preview_write",
      arguments: { operation: "create_workspace", payload: { title: "Brief correlation" } },
    });
    const workspaceCreation = await client.callTool({
      name: "research_commit_write",
      arguments: { token: (workspacePreview.structuredContent as { token: string }).token },
    });
    const workspaceId = (workspaceCreation.structuredContent as { workspaceId: string }).workspaceId;
    const requestId = "412d82a0-0ed5-4b33-a8c5-04dc94d2063c";
    const rejected = await client.callTool({
      name: "research_preview_conversation_brief",
      arguments: {
        workspaceId, requestId,
        payload: { title: "Reject unverifiable anchors", text: "A paraphrase offered as evidence.",
          evidence: [{ workspaceId, sourceId: "missing", sectionId: "missing", version: "missing", passage: "Invented excerpt" }] },
      },
    });
    assert.equal(rejected.isError, true);
    assert.match(JSON.stringify(rejected.content), /research_get_passage/);
    const briefPreview = await client.callTool({
      name: "research_preview_conversation_brief",
      arguments: {
        workspaceId, requestId,
        payload: { title: "Reviewable brief", text: "A concise research summary." },
      },
    });
    assert.equal(briefPreview.isError, undefined);
    const briefPreviewData = briefPreview.structuredContent as { token: string; operation: string };
    assert.equal(briefPreviewData.operation, "save_conversation_brief");
    const pending = await client.callTool({ name: "research_list_write_previews", arguments: { offset: 0 } });
    const correlated = (pending.structuredContent as { reviews: { token: string; changes: { requestId?: string } }[] })
      .reviews.find(({ token }) => token === briefPreviewData.token);
    assert.equal(correlated?.changes.requestId, requestId);
    const savedBrief = await client.callTool({
      name: "research_commit_write", arguments: { token: briefPreviewData.token },
    });
    assert.equal(savedBrief.isError, undefined);
    const reopened = await client.callTool({ name: "research_get_workspace", arguments: { workspaceId } });
    const savedEntry = (reopened.structuredContent as { entries: { kind: string; requestId?: string }[] })
      .entries.find(({ kind }) => kind === "conversation_brief");
    assert.equal(savedEntry?.requestId, undefined);
  } finally {
    await client.close();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    store.db.close();
  }
});

test("MCP discovery, UI resource, live research trail and durable readback", {
  skip: !process.env.LINKTRAIL_LIVE_SOURCES,
  timeout: 35_000,
}, async () => {
  const store = new Store(":memory:");
  const app = toNodeHandler(createMcpHandler(() => makeServer(store, "test")));
  const server = createServer((req, res) => { void app(req, res); });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const client = new Client({ name: "LinkTrail live test", version: "1" });
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const result = await client.callTool({ name, arguments: args });
    assert.equal(result.isError, undefined, JSON.stringify(result.content));
    return { ...result, structuredContent: result.structuredContent as Record<string, any> };
  };
  const apply = async (operation: string, payload: Record<string, unknown>, workspaceId?: string) => {
    const plan = await call("research_preview_write", { operation, payload, workspaceId });
    const result = await call("research_commit_write", { token: plan.structuredContent.token });
    return result.structuredContent;
  };
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${address.port}/mcp`)));
    const { tools } = await client.listTools();
    const open = tools.find((t) => t.name === "research_open_workspace");
    assert.deepEqual(open?._meta?.["openai/ui"], { entrypoints: [{ type: "thread" }, { type: "global" }] });
    assert.equal((await client.readResource({ uri: APP_URI })).contents[0].mimeType, "text/html;profile=mcp-app");
    assert.deepEqual((await call("research_list_workspaces")).structuredContent, { workspaces: [] });
    const xdof = await apply("create_workspace", { title: "XDOF" });
    const robo = await apply("create_workspace", { title: "Robocurve" });
    await apply("import_source", { url: EMBER }, xdof.workspaceId);
    const job = await apply("import_source", { url: JOBCURVE }, robo.workspaceId);
    const links = (await call("research_list_source_links", job)).structuredContent.links;
    const child = links.find((l: { url: string }) => l.url === "https://roboharm.ai/");
    assert.ok(child);
    const savedChild = await apply("follow_link", { sourceId: job.sourceId, version: job.version, linkId: child.id }, robo.workspaceId);
    const { connections } = (await call("research_connections", savedChild)).structuredContent;
    assert.equal(connections[0].kind, "hypothesis");
    assert.equal(connections[0].evidence.some((e: { passage: string }) => /declares a task.*57% of the time/i.test(e.passage)), true);
    assert.equal(connections[0].evidence.some((e: { passage: string }) => /human reviewers/i.test(e.passage)), true);
    const anchor = connections[0].evidence[0];
    const exact = await call("research_get_passage", anchor);
    assert.equal(exact.structuredContent.passage.passage, anchor.passage);
    await apply("save_question", { ...anchor, text: "How would independent end-state verification change this experiment?" }, robo.workspaceId);
    const saved = await apply("save_hypothesis", { text: connections[0].question, evidence: connections[0].evidence }, robo.workspaceId);
    const enabled = await call("research_set_reading", { workspaceId: robo.workspaceId, action: "enable" });
    const checkpoint = { ...savedChild, sectionId: anchor.sectionId, position: 0.2, action: "save",
      trackingId: enabled.structuredContent.reading.trackingId, eventId: "mcp-checkpoint", activeSeconds: 10 };
    await call("research_set_reading", checkpoint);
    await call("research_set_reading", checkpoint);
    const reopened = await call("research_open_workspace", { workspaceId: robo.workspaceId });
    assert.equal(reopened.structuredContent.reading.sourceId, savedChild.sourceId);
    assert.equal(reopened.structuredContent.reading.activeSeconds, 10);
    assert.equal(reopened.structuredContent.entries.find((entry: { id: string }) => entry.id === saved.entryId).status, "untested");
    assert.equal(reopened.structuredContent.relationships[0].targetId, savedChild.sourceId);
  } finally {
    await client.close();
    await new Promise<void>((resolve, reject) => server.close((err) => err ? reject(err) : resolve()));
    store.db.close();
  }
});
