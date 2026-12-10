import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Store } from "../server/store.js";
import { ResearchError, type PreviewInput } from "../server/contracts.js";
import type { RetrievedSource } from "../server/retrieval.js";

const owner = "reader";
const mockUrl = "https://linktrail-source.example/a";
const childUrl = "https://linktrail-source.example/b";
const sample = "The robot checks its state after completion.";
function fixture(url: string, version: string): RetrievedSource {
  return {
    originalUrl: url, canonicalUrl: url, type: "web", title: url === mockUrl ? "First source" : "Child source", status: "retrieved",
    retrievedAt: "2026-12-10T18:45:00.000Z", version,
    sections: [{ id: "intro", heading: "Introduction", anchor: "intro", text: sample, html: `<p>${sample}</p>` }],
    links: url === mockUrl ? [{ id: "link", url: childUrl, label: "Child", sectionId: "intro", context: sample, type: "link", provenance: "hyperlink" }] : [],
  };
}
const error = (code: string) => (value: unknown) => value instanceof ResearchError && value.code === code;

test("versioned evidence, ownership, indexing, retry and reading state survive reopening", async () => {
  const temp = await mkdtemp(join(tmpdir(), "linktrail-test-"));
  let store: Store;
  let revision = "rev-1";
  const retrieve = async (url: string) => fixture(url, revision);
  const path = join(temp, "research.sqlite");
  store = new Store(path, retrieve);
  const preview = (operation: PreviewInput["operation"], payload: PreviewInput["payload"], workspaceId?: string) =>
    store.preview(owner, { operation, payload, workspaceId }).token;
  const commit = (operation: PreviewInput["operation"], payload: PreviewInput["payload"], workspaceId?: string) =>
    store.commit(owner, preview(operation, payload, workspaceId));
  try {
    assert.deepEqual(store.list(owner), []);
    const { workspaceId } = await commit("create_workspace", { title: "Research", objective: "Check completion" });
    assert.throws(() => store.snapshot("other", workspaceId), error("NOT_FOUND"));
    const cancelled = preview("save_question", { text: "Cancelled" }, workspaceId);
    assert.ok(cancelled);
    assert.equal(store.snapshot(owner, workspaceId).entries.length, 0);
    const pending = preview("import_source", { url: mockUrl }, workspaceId);
    await assert.rejects(store.commit("other", pending), error("PREVIEW_EXPIRED"));
    const [result, replay] = await Promise.all([store.commit(owner, pending), store.commit(owner, pending)]);
    assert.deepEqual(result, replay);
    assert.equal(store.snapshot(owner, workspaceId).sources.length, 1);
    await assert.rejects(store.commit(owner, cancelled), error("STALE_WORKSPACE"));
    const sourceId = result.sourceId!;
    const follow = await commit("follow_link", { sourceId, version: revision, linkId: "link" }, workspaceId);
    assert.equal(store.snapshot(owner, workspaceId).relationships[0].targetId, follow.sourceId);
    assert.equal(store.snapshot(owner, workspaceId).relationships[0].context, sample);
    assert.equal(store.search(owner, "completion").length, 2);
    assert.equal(store.search("other", "completion").length, 0);
    const selection = { workspaceId, sourceId, version: revision, sectionId: "intro", passage: sample };
    const { workspaceId: _id, ...payload } = selection;
    assert.throws(() => store.passage(owner, { ...selection, passage: "invented" }), error("INVALID_PASSAGE"));
    const highlight = await commit("save_highlight", payload, workspaceId);
    const duplicate = await commit("save_highlight", payload, workspaceId);
    assert.equal(highlight.entryId, duplicate.entryId);
    await commit("save_question", { ...payload, text: "How is the state checked?" }, workspaceId);
    await commit("save_finding", { text: "The fixture describes an independent check.", evidence: [selection] }, workspaceId);
    assert.equal(store.setReading(owner, { workspaceId, action: "save", ...payload, position: 0.4 }), null);
    store.setReading(owner, { workspaceId, action: "enable" });
    store.setReading(owner, { workspaceId, action: "save", ...payload, position: 0.4, activeSeconds: 16 });
    store.db.close();
    store = new Store(path, retrieve);
    assert.equal(store.snapshot(owner, workspaceId).reading?.position, 0.4);
    assert.equal(store.snapshot(owner, workspaceId).entries.length, 3);
    revision = "rev-2";
    const imported = await commit("import_source", { url: mockUrl }, workspaceId);
    assert.equal(imported.sourceId, sourceId);
    assert.equal(store.source(owner, workspaceId, sourceId).version, "rev-2");
    assert.equal(store.passage(owner, selection).version, "rev-1");
    await assert.rejects(commit("save_highlight", payload, workspaceId), error("STALE_VERSION"));
    store.setReading(owner, { workspaceId, action: "pause" });
    assert.equal(store.reading(owner, workspaceId)?.enabled, false);
    store.setReading(owner, { workspaceId, action: "delete" });
    assert.equal(store.reading(owner, workspaceId), null);
  } finally {
    store.db.close();
    await rm(temp, { force: true, recursive: true });
  }
});

test("a failed retrieval can be retried with the same preview token", async () => {
  let attempts = 0;
  const store = new Store(":memory:", async (url) => {
    attempts++;
    if (attempts === 1) throw new ResearchError("TIMEOUT", "Timed out");
    return fixture(url, "rev-1");
  });
  try {
    const create = store.preview(owner, { operation: "create_workspace", payload: { title: "Retry" } });
    const { workspaceId } = await store.commit(owner, create.token);
    assert.throws(() => store.preview(owner, { operation: "import_source", payload: {}, workspaceId }));
    assert.throws(() => store.preview(owner, { operation: "import_source", payload: { url: "bad-url" }, workspaceId }));
    const preview = store.preview(owner, { operation: "import_source", payload: { url: mockUrl }, workspaceId });
    await assert.rejects(store.commit(owner, preview.token), error("TIMEOUT"));
    assert.equal(store.snapshot(owner, workspaceId).sources.length, 0);
    const result = await store.commit(owner, preview.token);
    assert.ok(result.sourceId);
    assert.deepEqual(await store.commit(owner, preview.token), result);
    assert.equal(attempts, 2);
  } finally {
    store.db.close();
  }
});
