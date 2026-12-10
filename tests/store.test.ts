import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { Store } from "../server/store.js";
import { ResearchError, type PreviewInput } from "../server/contracts.js";
import { RetrievalError } from "../server/retrieval.js";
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

test("conversation briefs retain exact versioned evidence from authorized workspaces", async () => {
  let version = "rev-1";
  const store = new Store(":memory:", async (url) => fixture(url, version));
  const apply = (principal: string, input: PreviewInput) =>
    store.commit(principal, store.preview(principal, input).token);
  try {
    const { workspaceId } = await apply(owner, { operation: "create_workspace", payload: { title: "XDOF" } });
    const { workspaceId: notesId } = await apply(owner, { operation: "create_workspace", payload: { title: "Synthesis" } });
    const { sourceId } = await apply(owner, { workspaceId, operation: "import_source", payload: { url: mockUrl } });
    assert.ok(sourceId);
    version = "rev-2";
    await apply(owner, { workspaceId, operation: "import_source", payload: { url: mockUrl } });
    const input: PreviewInput = { workspaceId: notesId, operation: "save_conversation_brief", payload: {
      title: "Independent verification", text: "Separate reported completion from observed outcomes.",
      nextQuestion: "What would a blinded evaluator measure?",
      evidence: [{ workspaceId, sourceId, version: "rev-1", sectionId: "intro", passage: sample }],
    } };
    const plan = store.preview(owner, input);
    assert.equal(store.snapshot(owner, notesId).entries.length, 0);
    const result = await store.commit(owner, plan.token);
    const [saved] = store.snapshot(owner, notesId).entries;
    assert.equal(saved.id, result.entryId);
    assert.equal(saved.kind, "conversation_brief");
    assert.equal(saved.nextQuestion, input.payload.nextQuestion);
    assert.match(JSON.stringify(saved.evidence), /rev-1/);
    const { workspaceId: otherId } = await apply("other", { operation: "create_workspace", payload: { title: "Other" } });
    await assert.rejects(apply("other", { ...input, workspaceId: otherId }), error("NOT_FOUND"));
    assert.equal(store.snapshot("other", otherId).entries.length, 0);
  } finally {
    store.db.close();
  }
});

test("the review queue is owner-scoped and stale refresh creates a new approval only", async () => {
  const store = new Store(":memory:");
  try {
    const created = store.preview(owner, { operation: "create_workspace", payload: { title: "Review test" } });
    const { workspaceId } = await store.commit(owner, created.token);
    const previewQuestion = (text: string) => store.preview(owner, { workspaceId, operation: "save_question", payload: { text } });
    const one = previewQuestion("First");
    const two = previewQuestion("Second");
    assert.deepEqual(store.listPreviews(owner, 0).reviews.map(({ token, stale }) => [token, stale]), [[two.token, false], [one.token, false]]);
    assert.equal(store.listPreviews("other", 0).total, 0);
    assert.throws(() => store.refreshPreview("other", one.token), error("PREVIEW_EXPIRED"));
    await store.commit(owner, one.token);
    assert.equal(store.listPreviews(owner, 0).reviews[0].stale, true);
    await assert.rejects(store.commit(owner, two.token), error("STALE_WORKSPACE"));
    const refreshed = store.refreshPreview(owner, two.token);
    assert.notEqual(refreshed.token, two.token);
    assert.equal(store.snapshot(owner, workspaceId).entries.length, 1);
    assert.equal(store.listPreviews(owner, 0).total, 1);
    await assert.rejects(store.commit(owner, two.token), error("PREVIEW_EXPIRED"));
    await store.commit(owner, refreshed.token);
    assert.equal(store.listPreviews(owner, 0).total, 0);
  } finally {
    store.db.close();
  }
});

test("automatic public imports are opt-in, add-only, and stop when revoked during retrieval", async () => {
  let revision = "rev-1";
  let release: (() => void) | undefined;
  const waiting = new Promise<void>((resolve) => { release = resolve; });
  const store = new Store(":memory:", async (url) => {
    if (url === childUrl) await waiting;
    return fixture(url, revision);
  });
  try {
    const { workspaceId } = await store.commit(owner, store.preview(owner, {
      operation: "create_workspace", payload: { title: "Public source sandbox" },
    }).token);
    const publicLinks = [{ url: mockUrl, reason: "First source" }];
    await assert.rejects(store.importPublicSources(owner, workspaceId, publicLinks), error("IMPORT_REVIEW_REQUIRED"));
    assert.throws(() => store.setPublicImportPolicy("other", workspaceId, true), error("NOT_FOUND"));
    store.setPublicImportPolicy(owner, workspaceId, true);
    assert.equal(store.snapshot(owner, workspaceId).autoImport, true);
    assert.equal((await store.importPublicSources(owner, workspaceId, publicLinks)).imports[0].status, "saved");
    assert.equal(store.listPreviews(owner, 0).total, 0);
    const previous = store.snapshot(owner, workspaceId);
    revision = "rev-2";
    assert.equal((await store.importPublicSources(owner, workspaceId, publicLinks)).imports[0].status, "already_saved");
    assert.equal(store.snapshot(owner, workspaceId).sources[0].version, "rev-1");
    assert.equal(store.snapshot(owner, workspaceId).workspace?.version, previous.workspace?.version);
    const inFlight = store.importPublicSources(owner, workspaceId, [{ url: childUrl, reason: "Second source" }]);
    store.setPublicImportPolicy(owner, workspaceId, false);
    store.setPublicImportPolicy(owner, workspaceId, true);
    release?.();
    await assert.rejects(inFlight, error("IMPORT_REVIEW_REQUIRED"));
    assert.equal(store.snapshot(owner, workspaceId).sources.length, 1);
  } finally {
    store.db.close();
  }
});

test("the public import default is personal and applies only to newly created workspaces", async () => {
  const store = new Store(":memory:");
  const create = async (principal: string, title: string) => (await store.commit(principal,
    store.preview(principal, { operation: "create_workspace", payload: { title } }).token)).workspaceId;
  try {
    const existing = await create(owner, "Existing");
    store.setPublicImportDefault(owner, true);
    const anotherOwner = await create("other", "Other");
    const next = await create(owner, "New");
    assert.equal(store.snapshot(owner, existing).autoImport, false);
    assert.equal(store.snapshot("other", anotherOwner).autoImport, false);
    assert.equal(store.snapshot(owner, next).autoImport, true);
    store.setPublicImportDefault(owner, false);
    const later = await create(owner, "Later");
    assert.equal(store.snapshot(owner, later).autoImport, false);
    assert.equal(store.snapshot(owner, next).autoImport, true);
  } finally {
    store.db.close();
  }
});

test("one approval creates an interview workspace and imports a deduplicated public shortlist", async () => {
  const blocked = "https://linktrail-source.example/unavailable";
  const external = "https://linktrail-source.example/large.pdf";
  const retrieved: string[] = [];
  const store = new Store(":memory:", async (url) => {
    retrieved.push(url);
    if (url === blocked) throw new RetrievalError("unavailable", "This source could not be retrieved.");
    const source = fixture(url, "rev-1");
    return url === external ? { ...source, status: "external", sections: [], message: "Open the original." } : source;
  });
  try {
    const preview = store.preview(owner, {
      operation: "import_sources",
      payload: { title: "Interview prep", objective: "Understand the role", sources: [
        { url: mockUrl, reason: "Product documentation" },
        { url: mockUrl + "#intro", reason: "Same document" },
        { url: blocked, reason: "Additional context" },
        { url: external, reason: "Technical paper" },
      ] },
    });
    assert.deepEqual(store.list(owner), []);
    assert.deepEqual(retrieved, []);
    await assert.rejects(store.commit("other", preview.token), error("PREVIEW_EXPIRED"));
    const receipt = await store.commit(owner, preview.token);
    assert.deepEqual(retrieved, [mockUrl, blocked, external]);
    assert.deepEqual(receipt.imports?.map(({ status }) => status), ["saved", "failed", "external"]);
    assert.equal(receipt.imports?.[1].retryable, true);
    assert.equal(store.snapshot(owner, receipt.workspaceId).sources.length, 2);
    assert.deepEqual(await store.commit(owner, preview.token), receipt);
    assert.equal(retrieved.length, 3);
    const pending = store.preview(owner, {
      workspaceId: receipt.workspaceId, operation: "import_sources",
      payload: { sources: [{ url: childUrl, reason: "Related evidence" }] },
    });
    store.cancel(owner, pending.token);
    await assert.rejects(store.commit(owner, pending.token), error("PREVIEW_EXPIRED"));
    assert.equal(retrieved.length, 3);
  } finally {
    store.db.close();
  }
});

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
    assert.deepEqual(store.cancel("other", cancelled), { cancelled: true });
    assert.deepEqual(store.cancel(owner, cancelled), { cancelled: true });
    assert.deepEqual(store.cancel(owner, cancelled), { cancelled: true });
    await assert.rejects(store.commit(owner, cancelled), error("PREVIEW_EXPIRED"));
    assert.equal(store.snapshot(owner, workspaceId).entries.length, 0);
    const stale = preview("save_question", { text: "Stale" }, workspaceId);
    const pending = preview("import_source", { url: mockUrl }, workspaceId);
    await assert.rejects(store.commit("other", pending), error("PREVIEW_EXPIRED"));
    const [result, replay] = await Promise.all([store.commit(owner, pending), store.commit(owner, pending)]);
    assert.deepEqual(result, replay);
    assert.equal(store.snapshot(owner, workspaceId).sources.length, 1);
    await assert.rejects(store.commit(owner, stale), error("STALE_WORKSPACE"));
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
    const trackingId = store.setReading(owner, { workspaceId, action: "enable" })?.trackingId;
    assert.ok(trackingId);
    const event = { workspaceId, action: "save" as const, ...payload, position: 0.4, activeSeconds: 16, eventId: "event-1", trackingId };
    assert.throws(() => store.setReading("other", event), error("NOT_FOUND"));
    store.setReading(owner, event);
    store.db.close();
    store = new Store(path, retrieve);
    assert.equal(store.setReading(owner, event)?.activeSeconds, 16);
    const advanced = store.setReading(owner, { ...event, eventId: "event-2", position: 0.6 });
    assert.equal(advanced?.activeSeconds, 32);
    assert.deepEqual(store.setReading(owner, event), advanced);
    assert.equal(store.snapshot(owner, workspaceId).entries.length, 3);
    revision = "rev-2";
    const imported = await commit("import_source", { url: mockUrl }, workspaceId);
    assert.equal(imported.sourceId, sourceId);
    assert.equal(store.source(owner, workspaceId, sourceId).version, "rev-2");
    assert.equal(store.passage(owner, selection).version, "rev-1");
    assert.equal(store.setReading(owner, { ...event, eventId: "old-revision" })?.version, "rev-1");
    await assert.rejects(commit("save_highlight", payload, workspaceId), error("STALE_VERSION"));
    store.setReading(owner, { workspaceId, action: "pause" });
    assert.equal(store.reading(owner, workspaceId)?.enabled, false);
    assert.equal(store.setReading(owner, { ...event, eventId: "while-paused" })?.activeSeconds, 48);
    store.setReading(owner, { workspaceId, action: "enable" });
    assert.equal(store.setReading(owner, { ...event, eventId: "stale-after-pause" })?.activeSeconds, 48);
    store.setReading(owner, { workspaceId, action: "delete" });
    assert.equal(store.reading(owner, workspaceId), null);
    assert.deepEqual(store.db.prepare("SELECT * FROM readingEvent").all(), []);
    store.setReading(owner, { workspaceId, action: "enable" });
    assert.equal(store.setReading(owner, { ...event, eventId: "stale-after-deletion" })?.position, undefined);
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
    assert.deepEqual(store.cancel(owner, preview.token), { cancelled: false });
    assert.equal(attempts, 2);
  } finally {
    store.db.close();
  }
});

test("canceling an in-flight write prevents commit after retrieval", async () => {
  let finishRetrieval!: (source: RetrievedSource) => void;
  const retrieval = new Promise<RetrievedSource>((resolve) => { finishRetrieval = resolve; });
  const store = new Store(":memory:", () => retrieval);
  try {
    const create = store.preview(owner, { operation: "create_workspace", payload: { title: "Cancel" } });
    const { workspaceId } = await store.commit(owner, create.token);
    const preview = store.preview(owner, { workspaceId, operation: "import_source", payload: { url: mockUrl } });
    const pending = store.commit(owner, preview.token);
    assert.deepEqual(store.cancel("other", preview.token), { cancelled: true });
    assert.deepEqual(store.cancel(owner, preview.token), { cancelled: true });
    finishRetrieval(fixture(mockUrl, "rev-1"));
    await assert.rejects(pending, error("PREVIEW_EXPIRED"));
    assert.deepEqual(store.snapshot(owner, workspaceId).sources, []);
  } finally {
    store.db.close();
  }
});
