import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { connectionOutput } from "../server/connections.js";
import type { PreviewInput } from "../server/contracts.js";
import { makeServer } from "../server/register.js";
import type { RetrievedSource } from "../server/retrieval.js";
import { Store } from "../server/store.js";

const currentPassage = "Volunteers classified seagrass beds using standardized transects.";
const questionPassage = "Denitrification rates increased after tidal reconnection.";
const selectionPassage = "Satellite surveys of seagrass beds were validated against boat transects.";
const objectivePassage = "Saltmarsh sediment accretion was monitored with surface elevation tables.";
const fixtures = {
  current: currentPassage,
  nitrogen: "The appendices describe field procedures. ".repeat(20) + questionPassage,
  mapping: selectionPassage,
  sediment: objectivePassage,
  private: "Denitrification increased after tidal reconnection and co-occurred with seagrass and saltmarsh sediment accretion.",
  local: questionPassage,
  unrelated: "The catalog identifies manuscripts by century.",
};
const url = (name: keyof typeof fixtures) => "https://field-notes.example/" + name;
function fixture(originalUrl: string): RetrievedSource {
  const name = new URL(originalUrl).pathname.slice(1) as keyof typeof fixtures;
  return {
    originalUrl, canonicalUrl: originalUrl, title: "Notebook " + name, status: "retrieved", type: "web",
    version: "revision-" + name, retrievedAt: "2026-12-10T00:00:00.000Z",
    sections: [{ id: "observations", heading: "Observations", anchor: "observations", text: fixtures[name], html: "" }],
    links: [],
  };
}

test("MCP connections rank an unrelated research topic from question, selection, and objective within the owner's workspaces", async () => {
  const owner = "wetlands-researcher";
  const store = new Store(":memory:", async (input) => fixture(input));
  const app = toNodeHandler(createMcpHandler(() => makeServer(store, owner)));
  const server = createServer((req, res) => { void app(req, res); });
  const client = new Client({ name: "Contextual connections test", version: "1" });
  const apply = (input: PreviewInput, as = owner) => store.commit(as, store.preview(as, input).token);
  const workspace = async (title: string, objective?: string, as = owner) =>
    (await apply({ operation: "create_workspace", payload: { title, objective } }, as)).workspaceId;
  const add = (workspaceId: string, name: keyof typeof fixtures, as = owner) =>
    apply({ workspaceId, operation: "import_source", payload: { url: url(name) } }, as);

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address === "object");
    await client.connect(new StreamableHTTPClientTransport(new URL("http://127.0.0.1:" + address.port + "/mcp")));
    const currentWorkspace = await workspace("Coastal restoration", "Evaluate saltmarsh sediment accretion.");
    const earlier = await workspace("Earlier fieldwork");
    const otherOwner = await workspace("Private fieldwork", undefined, "someone-else");
    const current = await add(currentWorkspace, "current");
    await add(currentWorkspace, "local");
    await add(earlier, "current");
    await add(earlier, "nitrogen");
    await add(earlier, "mapping");
    await add(earlier, "sediment");
    await add(earlier, "unrelated");
    const privateDocument = await add(otherOwner, "private", "someone-else");

    const call = async (name: string, args: Record<string, unknown>) => {
      const result = await client.callTool({ name, arguments: args });
      return {
        isError: "isError" in result ? result.isError : undefined,
        content: "content" in result ? result.content : [],
        structuredContent: result.structuredContent as Record<string, unknown> | undefined,
      };
    };
    const find = async (args: Record<string, unknown>) => {
      const result = await call("research_connections", { ...current, ...args });
      assert.equal(result.isError, undefined, JSON.stringify(result.content));
      return connectionOutput.parse(result.structuredContent).connections;
    };
    const [fromObjective] = await find({});
    assert.deepEqual(fromObjective.evidence.map(({ passage }) => passage), [objectivePassage]);
    assert.match(fromObjective.why, /workspace objective/);

    const selectedPassage = { sectionId: "observations", passage: currentPassage };
    const [fromSelection] = await find({ selectedPassage });
    assert.deepEqual(fromSelection.evidence.map(({ passage }) => passage), [currentPassage, selectionPassage, objectivePassage]);
    assert.match(fromSelection.why, /selected passage/);

    const question = "How did denitrification change after tidal reconnection?";
    const [combined] = await find({ question, selectedPassage });
    assert.equal(combined.kind, "suggestion");
    assert.equal(combined.question, question);
    assert.match(combined.why, /active question.*selected passage.*workspace objective/);
    assert.deepEqual(combined.evidence.map(({ passage }) => passage), [currentPassage, questionPassage, selectionPassage, objectivePassage]);
    assert.ok(combined.evidence.slice(1).every((item) => item.workspaceId === earlier));
    assert.ok(combined.evidence.slice(1).every((item) => item.url !== url("current")));
    for (const evidence of combined.evidence) {
      const exact = await call("research_get_passage", evidence);
      assert.equal(exact.isError, undefined, JSON.stringify(exact.content));
      assert.deepEqual(exact.structuredContent?.passage, store.passage(owner, {
        workspaceId: evidence.workspaceId, sourceId: evidence.sourceId, version: evidence.version,
        sectionId: evidence.sectionId, passage: evidence.passage,
      }));
    }

    const fabricated = await call("research_connections", {
      ...current, selectedPassage: { ...selectedPassage, passage: "A fabricated citation." },
    });
    assert.equal(fabricated.isError, true);
    assert.deepEqual(fabricated.structuredContent?.error, {
      code: "INVALID_PASSAGE", message: "The passage does not match its source version and section.",
    });
    const inaccessible = await call("research_connections", privateDocument);
    assert.equal(inaccessible.isError, true);
    assert.equal((inaccessible.structuredContent?.error as { code: string }).code, "NOT_FOUND");
  } finally {
    await client.close();
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    store.db.close();
  }
});
