import { createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { payloads, ResearchError, type importResultSchema, type Operation, type PreviewInput, type Reading, type ReadingInput, workspaceSchema } from "./contracts.js";
import { retrieveSource, RetrievalError, type RetrievedSource } from "./retrieval.js";

type Workspace = z.infer<typeof workspaceSchema>;
type Source = RetrievedSource & { id: string; workspaceId: string };
type Anchor = { workspaceId: string; sourceId: string; version: string; sectionId: string; passage: string };
type Receipt = { workspaceId: string; sourceId?: string; version?: string; entryId?: string; imports?: z.infer<typeof importResultSchema>[] };
type Pending = { workspaceId: string | null; expected: number | null; operation: Operation; payload: string; receipt: string | null; expires: number };
type Origin = { sourceId: string; version: string; linkId: string; url: string; type: string; context: string; sectionId: string; depth: number };

const now = () => new Date().toISOString();
const parse = <T>(value: unknown) => JSON.parse(String(value)) as T;
const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
export function summarize({ id, workspaceId, title, canonicalUrl, type, status, version }: Source) {
  return { id, workspaceId, title, canonicalUrl, type, status, version };
}

export class Store {
  readonly db: DatabaseSync;
  constructor(path: string, private readonly retrieve = retrieveSource) {
    this.db = new DatabaseSync(path);
    this.db.exec(`
      PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
      CREATE TABLE IF NOT EXISTS workspace (
        id TEXT PRIMARY KEY, owner TEXT NOT NULL, title TEXT NOT NULL, objective TEXT NOT NULL,
        version INTEGER NOT NULL DEFAULT 1, createdAt TEXT NOT NULL, updatedAt TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active'
      );
      CREATE TABLE IF NOT EXISTS source (
        id TEXT PRIMARY KEY, workspaceId TEXT NOT NULL REFERENCES workspace(id),
        canonicalUrl TEXT NOT NULL, version TEXT NOT NULL, depth INTEGER NOT NULL,
        UNIQUE(workspaceId, canonicalUrl)
      );
      CREATE TABLE IF NOT EXISTS revision (
        sourceId TEXT NOT NULL REFERENCES source(id), version TEXT NOT NULL, data TEXT NOT NULL,
        PRIMARY KEY (sourceId, version)
      );
      CREATE TABLE IF NOT EXISTS relationship (
        workspaceId TEXT NOT NULL REFERENCES workspace(id), sourceId TEXT NOT NULL REFERENCES source(id),
        version TEXT NOT NULL, linkId TEXT NOT NULL, targetId TEXT NOT NULL REFERENCES source(id),
        url TEXT NOT NULL, type TEXT NOT NULL, context TEXT NOT NULL, sectionId TEXT NOT NULL,
        PRIMARY KEY(sourceId, version, linkId)
      );
      CREATE TABLE IF NOT EXISTS entry (
        id TEXT PRIMARY KEY, workspaceId TEXT NOT NULL REFERENCES workspace(id),
        fingerprint TEXT NOT NULL, data TEXT NOT NULL, UNIQUE(workspaceId, fingerprint)
      );
      CREATE TABLE IF NOT EXISTS pending (
        token TEXT PRIMARY KEY, owner TEXT NOT NULL, workspaceId TEXT, expected INTEGER,
        operation TEXT NOT NULL, payload TEXT NOT NULL, receipt TEXT, expires INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS reading (
        workspaceId TEXT PRIMARY KEY REFERENCES workspace(id), data TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS readingEvent (
        workspaceId TEXT NOT NULL REFERENCES reading(workspaceId) ON DELETE CASCADE,
        eventId TEXT NOT NULL, PRIMARY KEY(workspaceId, eventId)
      );
      CREATE VIRTUAL TABLE IF NOT EXISTS passages USING fts5(workspaceId UNINDEXED, sourceId UNINDEXED, version UNINDEXED, sectionId UNINDEXED, heading, body);
    `);
  }

  list(owner: string): Workspace[] {
    return this.db.prepare("SELECT id,title,objective,version,createdAt,updatedAt,status FROM workspace WHERE owner=? ORDER BY updatedAt DESC,id").all(owner) as Workspace[];
  }
  workspace(owner: string, id: string): Workspace {
    const row = this.db.prepare("SELECT id,title,objective,version,createdAt,updatedAt,status FROM workspace WHERE owner=? AND id=?").get(owner, id);
    if (!row) throw new ResearchError("NOT_FOUND", "This workspace is unavailable.");
    return workspaceSchema.parse(row);
  }
  snapshot(owner: string, workspaceId?: string) {
    const workspaces = this.list(owner);
    const workspace = workspaceId ? this.workspace(owner, workspaceId) : workspaces[0] ?? null;
    if (!workspace) return { workspace, workspaces, sources: [], relationships: [], entries: [], reading: null };
    return {
      workspace, workspaces,
      sources: this.db.prepare("SELECT r.data FROM source s JOIN revision r ON r.sourceId=s.id AND r.version=s.version WHERE s.workspaceId=? ORDER BY s.rowid").all(workspace.id)
        .map((row) => summarize(parse<Source>(row.data))),
      relationships: this.db.prepare("SELECT sourceId,version,linkId,targetId,url,type,context,sectionId FROM relationship WHERE workspaceId=? ORDER BY rowid").all(workspace.id),
      entries: this.db.prepare("SELECT data FROM entry WHERE workspaceId=? ORDER BY rowid DESC LIMIT 100").all(workspace.id).map((row) => parse<Record<string, unknown>>(row.data)),
      reading: this.reading(owner, workspace.id),
    };
  }
  source(owner: string, workspaceId: string, sourceId: string, version?: string): Source {
    this.workspace(owner, workspaceId);
    const row = this.db.prepare("SELECT r.data FROM source s JOIN revision r ON r.sourceId=s.id AND r.version=COALESCE(?,s.version) WHERE s.workspaceId=? AND s.id=?")
      .get(version ?? null, workspaceId, sourceId);
    if (!row) throw new ResearchError("NOT_FOUND", "This source or revision is unavailable.");
    return parse<Source>(row.data);
  }
  passage(owner: string, a: Anchor, current = false) {
    const source = this.source(owner, a.workspaceId, a.sourceId, current ? undefined : a.version);
    if (source.version !== a.version) throw new ResearchError("STALE_VERSION", "The source changed. Reopen the current version to save a new selection.");
    const section = source.sections.find((s) => s.id === a.sectionId);
    const passage = normalize(a.passage);
    const exact = section ? normalize(section.text) : "";
    const offset = exact.indexOf(passage);
    if (offset < 0 || !passage) throw new ResearchError("INVALID_PASSAGE", "The passage does not match its source version and section.");
    return { ...a, title: source.title, url: source.canonicalUrl, heading: section!.heading,
      anchor: section!.anchor, context: exact.slice(Math.max(0, offset - 220), offset + passage.length + 220) };
  }
  search(owner: string, query: string, workspaceId?: string, limit = 12, exclude?: { workspaceId: string; url: string }) {
    if (workspaceId) this.workspace(owner, workspaceId);
    const words = [...new Set(query.match(/[\p{L}\p{N}]+/gu) ?? [])].slice(0, 10);
    if (!words.length) return [];
    return this.db.prepare(`
      SELECT p.workspaceId, p.sourceId, p.version, p.sectionId, p.heading,
        snippet(passages, 5, '', '', ' … ', 35) AS excerpt, w.title AS workspaceTitle,
        s.canonicalUrl AS url
      FROM passages p JOIN source s ON s.id=p.sourceId AND s.version=p.version
      JOIN workspace w ON w.id=s.workspaceId
      WHERE passages MATCH ? AND w.owner=? AND (? IS NULL OR w.id=?)
        AND (? IS NULL OR w.id<>?) AND (? IS NULL OR s.canonicalUrl<>?)
      ORDER BY rank, s.canonicalUrl, p.workspaceId, p.sectionId LIMIT ?
    `).all(words.map((word) => `"${word}"`).join(" OR "), owner, workspaceId ?? null, workspaceId ?? null,
      exclude?.workspaceId ?? null, exclude?.workspaceId ?? null, exclude?.url ?? null, exclude?.url ?? null, limit) as {
      workspaceId: string; sourceId: string; version: string; sectionId: string; heading: string;
      excerpt: string; workspaceTitle: string; url: string;
    }[];
  }
  private atomic<T>(run: () => T): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = run();
      this.db.exec("COMMIT");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }
  private origin(owner: string, workspaceId: string, args: z.infer<typeof payloads.follow_link>): Origin {
    const source = this.source(owner, workspaceId, args.sourceId);
    if (source.version !== args.version) throw new ResearchError("STALE_VERSION", "This link belongs to a previous version. Refresh the reader first.");
    const link = source.links.find((l) => l.id === args.linkId);
    if (!link) throw new ResearchError("NOT_FOUND", "This link is unavailable.");
    const row = this.db.prepare("SELECT depth FROM source WHERE workspaceId=? AND id=?").get(workspaceId, source.id)!;
    const existingEdge = this.db.prepare("SELECT 1 FROM relationship WHERE sourceId=? AND version=? AND linkId=?").get(source.id, source.version, link.id);
    if (Number(row.depth) >= 5 && !existingEdge) throw new ResearchError("DEPTH_LIMIT", "This branch reached five hops. Import the destination directly to start a new branch.");
    return { sourceId: source.id, version: source.version, linkId: link.id, url: link.url, type: link.type, context: link.context, sectionId: link.sectionId, depth: Number(row.depth) + 1 };
  }
  preview(owner: string, input: PreviewInput) {
    const { operation } = input;
    const payload = payloads[operation].parse(input.payload);
    const batch = operation === "import_sources" ? payloads.import_sources.parse(payload) : undefined;
    if (batch && (input.workspaceId ? batch.title !== undefined || batch.objective !== undefined : !batch.title)) {
      throw new ResearchError("INVALID_ARGUMENT", "Choose an existing workspace or provide a title for a new one.");
    }
    if (batch) {
      const unique = new Map<string, typeof batch.sources[number]>();
      for (const item of batch.sources) {
        const url = new URL(item.url);
        url.hash = "";
        if (!unique.has(url.href)) unique.set(url.href, { ...item, url: url.href });
      }
      batch.sources = [...unique.values()];
    }
    const changes = batch ?? payload;
    const workspace = operation === "create_workspace" || (batch && !input.workspaceId) ? null : this.workspace(owner, input.workspaceId ?? "");
    const token = randomUUID();
    const expires = Date.now() + 15 * 60_000;
    const where = workspace ? ` in ${workspace.title}` : "";
    let summary = "";
    switch (operation) {
      case "create_workspace": summary = `Create “${payloads.create_workspace.parse(payload).title}”`; break;
      case "import_source": summary = `Retrieve and save ${payloads.import_source.parse(payload).url}${where}`; break;
      case "import_sources": summary = `Review ${batch!.sources.length} source(s) ${workspace ? where.trim() : `and create “${batch!.title}”`}`; break;
      case "follow_link": summary = `Open and record ${this.origin(owner, workspace!.id, payloads.follow_link.parse(payload)).url}${where}`; break;
      default: summary = `Save ${operation.replace("save_", "").replaceAll("_", " ")}${where}`;
    }
    this.atomic(() => {
      this.db.prepare("DELETE FROM pending WHERE expires < ? AND receipt IS NULL").run(Date.now());
      if (Number(this.db.prepare("SELECT count(*) AS n FROM pending WHERE owner=? AND receipt IS NULL").get(owner)?.n) >= 100) {
        throw new ResearchError("PENDING_LIMIT", "There are too many pending changes. Wait for older previews to expire.");
      }
      this.db.prepare("INSERT INTO pending(token,owner,workspaceId,expected,operation,payload,expires) VALUES(?,?,?,?,?,?,?)")
        .run(token, owner, workspace?.id ?? null, workspace?.version ?? null, operation, JSON.stringify(changes), expires);
    });
    return { token, operation, summary, changes, expiresAt: new Date(expires).toISOString() };
  }
  private createWorkspace(owner: string, title: string, objective: string) {
    const id = randomUUID();
    const stamp = now();
    this.db.prepare("INSERT INTO workspace(id,owner,title,objective,createdAt,updatedAt) VALUES(?,?,?,?,?,?)").run(id, owner, title, objective, stamp, stamp);
    return id;
  }
  private pending(owner: string, token: string): Pending {
    const item = this.db.prepare("SELECT workspaceId,expected,operation,payload,receipt,expires FROM pending WHERE token=? AND owner=?").get(token, owner) as Pending | undefined;
    if (!item || (!item.receipt && item.expires < Date.now())) throw new ResearchError("PREVIEW_EXPIRED", "This preview is unavailable or expired.");
    if (item.workspaceId) {
      const current = this.workspace(owner, item.workspaceId);
      if (!item.receipt && current.version !== item.expected) {
        throw new ResearchError("STALE_WORKSPACE", "The workspace changed after preview. Review the operation again.");
      }
    }
    if (item.receipt && !item.workspaceId) this.workspace(owner, parse<Receipt>(item.receipt).workspaceId);
    return item;
  }
  cancel(owner: string, token: string): { cancelled: boolean } {
    return this.atomic(() => {
      const item = this.db.prepare("SELECT workspaceId, receipt FROM pending WHERE token=? AND owner=?").get(token, owner);
      if (!item) return { cancelled: true };
      if (item.workspaceId) this.workspace(owner, String(item.workspaceId));
      if (item.receipt) return { cancelled: false };
      this.db.prepare("DELETE FROM pending WHERE token=? AND owner=?").run(token, owner);
      return { cancelled: true };
    });
  }
  async commit(owner: string, token: string): Promise<Receipt> {
    const item = this.pending(owner, token);
    if (item.receipt) return parse(item.receipt);
    const body: unknown = JSON.parse(item.payload);
    const workspaceId = item.workspaceId ?? "";
    const batch = item.operation === "import_sources" ? payloads.import_sources.parse(body) : undefined;
    const fetched = batch && await Promise.all(batch.sources.map(async ({ url }) => {
      try { return { url, source: await this.retrieve(url) }; }
      catch (error) {
        if (!(error instanceof RetrievalError)) throw error;
        return { url, message: error.message };
      }
    }));
    const origin = item.operation === "follow_link" ? this.origin(owner, workspaceId, payloads.follow_link.parse(body)) : undefined;
    const url = item.operation === "import_source" ? payloads.import_source.parse(body).url : origin?.url;
    const known = origin && this.db.prepare(`SELECT s.id, s.version FROM relationship e JOIN source s ON s.id=e.targetId
      WHERE e.sourceId=? AND e.version=? AND e.linkId=?`).get(origin.sourceId, origin.version, origin.linkId);
    const downloaded = url && !known ? await this.retrieve(url) : undefined;
    return this.atomic(() => {
      const latest = this.pending(owner, token);
      if (latest.receipt) return parse<Receipt>(latest.receipt);
      let result: Receipt;
      if (latest.operation === "create_workspace") {
        const { title, objective } = payloads.create_workspace.parse(body);
        result = { workspaceId: this.createWorkspace(owner, title, objective) };
      } else if (batch && fetched) {
        const target = workspaceId || this.createWorkspace(owner, batch.title!, batch.objective ?? "");
        const saved = new Map<string, Source>();
        const imports = fetched.map(({ url, source, message }): NonNullable<Receipt["imports"]>[number] => {
          if (!source) return { url, status: "failed", message: message ?? "This source could not be retrieved." };
          try {
            const record = saved.get(source.canonicalUrl) ?? this.saveSource(target, source);
            saved.set(source.canonicalUrl, record);
            return { url, status: record.status === "external" ? "external" : "saved", sourceId: record.id,
              ...(record.message ? { message: record.message } : {}) };
          } catch (error) {
            if (!(error instanceof ResearchError) || error.code !== "SOURCE_LIMIT") throw error;
            return { url, status: "failed", message: error.message };
          }
        });
        result = { workspaceId: target, imports };
      } else if (known) {
        result = { workspaceId, sourceId: String(known.id), version: String(known.version) };
      } else if (downloaded) {
        const source = this.saveSource(workspaceId, downloaded, origin);
        result = { workspaceId, sourceId: source.id, version: source.version };
      } else {
        result = { workspaceId, entryId: this.saveEntry(owner, workspaceId, latest.operation, body) };
      }
      if (workspaceId && !known) this.db.prepare("UPDATE workspace SET version=version+1,updatedAt=? WHERE id=?").run(now(), workspaceId);
      this.db.prepare("UPDATE pending SET receipt=? WHERE token=?").run(JSON.stringify(result), token);
      return result;
    });
  }
  private saveSource(workspaceId: string, downloaded: RetrievedSource, origin?: Origin): Source {
    const existing = this.db.prepare("SELECT id FROM source WHERE workspaceId=? AND canonicalUrl=?").get(workspaceId, downloaded.canonicalUrl);
    const id = existing ? String(existing.id) : randomUUID();
    const source = { ...downloaded, id, workspaceId };
    if (!existing && Number(this.db.prepare("SELECT count(*) AS n FROM source WHERE workspaceId=?").get(workspaceId)?.n) >= 100) {
      throw new ResearchError("SOURCE_LIMIT", "This workspace reached its 100-source limit.");
    }
    this.db.prepare(`INSERT INTO source(id,workspaceId,canonicalUrl,version,depth) VALUES(?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET version=excluded.version,depth=min(depth,excluded.depth)`).run(id, workspaceId, source.canonicalUrl, source.version, origin?.depth ?? 0);
    const { changes } = this.db.prepare("INSERT OR IGNORE INTO revision(sourceId,version,data) VALUES(?,?,?)").run(id, source.version, JSON.stringify(source));
    if (changes) {
      const index = this.db.prepare("INSERT INTO passages(workspaceId,sourceId,version,sectionId,heading,body) VALUES(?,?,?,?,?,?)");
      for (const section of source.sections) index.run(workspaceId, id, source.version, section.id, section.heading, section.text);
    }
    if (origin) this.db.prepare("INSERT OR IGNORE INTO relationship VALUES(?,?,?,?,?,?,?,?,?)")
      .run(workspaceId, origin.sourceId, origin.version, origin.linkId, id, origin.url, origin.type, origin.context, origin.sectionId);
    return source;
  }
  private saveEntry(owner: string, workspaceId: string, operation: Operation, body: unknown): string {
    const kind = operation.replace("save_", "");
    const id = randomUUID();
    const timestamp = now();
    let record: Record<string, unknown>;
    switch (operation) {
      case "save_highlight": {
        const { note, ...anchor } = payloads.save_highlight.parse(body);
        const passage = this.passage(owner, { ...anchor, workspaceId }, true);
        record = { text: anchor.passage, note, evidence: [passage] };
        break;
      }
      case "save_question": {
        const { sourceId, version, sectionId, passage, text } = payloads.save_question.parse(body);
        if (passage && (!sourceId || !version || !sectionId)) throw new ResearchError("INVALID_PASSAGE", "Add the source version and section for this passage.");
        const source = sourceId ? this.source(owner, workspaceId, sourceId) : undefined;
        if (source && version && source.version !== version) throw new ResearchError("STALE_VERSION", "The source changed. Reopen it to link this question.");
        record = { text, sourceId, version, sectionId, status: "open", objective: this.workspace(owner, workspaceId).objective,
          evidence: sourceId && version && sectionId && passage ? [this.passage(owner, { workspaceId, sourceId, version, sectionId, passage }, true)] : [] };
        break;
      }
      case "save_finding":
      case "save_hypothesis": {
        const args = payloads[operation].parse(body);
        record = { text: args.text, evidence: args.evidence.map((a) => this.passage(owner, a, true)), reviewStatus: "user_approved",
          confidence: "unrated", ...(operation === "save_hypothesis" ? { status: "untested" } : {}) };
        break;
      }
      case "save_learning_attempt": {
        const { evidence, ...attempt } = payloads.save_learning_attempt.parse(body);
        record = { ...attempt, ...(evidence ? { evidence: evidence.map((item) => this.passage(owner, item)) } : {}) };
        break;
      }
      case "save_conversation_brief": {
        const { evidence, ...brief } = payloads.save_conversation_brief.parse(body);
        record = { ...brief, evidence: (evidence ?? []).map((item) => this.passage(owner, item)) };
        break;
      }
      default: throw new ResearchError("UNSUPPORTED", "This change is unsupported.");
    }
    const fingerprint = createHash("sha256").update(JSON.stringify([kind, record])).digest("hex");
    this.db.prepare("INSERT OR IGNORE INTO entry(id,workspaceId,fingerprint,data) VALUES(?,?,?,?)")
      .run(id, workspaceId, fingerprint, JSON.stringify({ ...record, id, kind, createdAt: timestamp }));
    return String(this.db.prepare("SELECT id FROM entry WHERE workspaceId=? AND fingerprint=?").get(workspaceId, fingerprint)?.id);
  }
  reading(owner: string, workspaceId: string): Reading | null {
    this.workspace(owner, workspaceId);
    const row = this.db.prepare("SELECT data FROM reading WHERE workspaceId=?").get(workspaceId);
    if (!row) return null;
    const state = parse<Reading>(row.data);
    if (state.enabled && !state.trackingId) state.trackingId = `legacy:${workspaceId}`;
    return state;
  }
  setReading(owner: string, args: ReadingInput): Reading | null {
    return this.atomic(() => {
      const previous = this.reading(owner, args.workspaceId);
      if (args.action === "delete") {
        this.db.prepare("DELETE FROM reading WHERE workspaceId=?").run(args.workspaceId);
        return null;
      }
      if (args.action === "pause" && !previous) return null;
      let state: Reading = { ...previous, enabled: args.action === "enable" || (args.action === "save" && Boolean(previous?.enabled)) };
      if (args.action === "enable" && !previous?.enabled) state.trackingId = randomUUID();
      if (args.action === "save") {
        if (Boolean(args.eventId) !== Boolean(args.trackingId)) {
          throw new ResearchError("INVALID_READING_EVENT", "Reading events require both an event ID and a tracking ID.");
        }
        if (!previous?.enabled || (args.trackingId && args.trackingId !== previous.trackingId)) return previous;
        if (args.eventId && this.db.prepare("SELECT 1 FROM readingEvent WHERE workspaceId=? AND eventId=?").get(args.workspaceId, args.eventId)) return previous;
        if (!args.sourceId || !args.version) throw new ResearchError("MISSING_SOURCE", "A source and version are required.");
        const source = this.source(owner, args.workspaceId, args.sourceId, args.version);
        if (args.sectionId && !source.sections.some((s) => s.id === args.sectionId)) throw new ResearchError("INVALID_SECTION", "The reading section is unavailable.");
        const revisited = args.sectionId ? [`${source.id}:${source.version}:${args.sectionId}`] : [];
        state = { ...state, sourceId: args.sourceId, version: args.version, sectionId: args.sectionId,
          position: args.position, activeSeconds: (previous.activeSeconds ?? 0) + (args.activeSeconds ?? 0),
          revisitedSections: [...new Set([...(previous.revisitedSections ?? []), ...revisited])].slice(-40) };
        if (args.eventId) this.db.prepare("INSERT INTO readingEvent VALUES(?,?)").run(args.workspaceId, args.eventId);
      }
      this.db.prepare("INSERT INTO reading VALUES(?,?) ON CONFLICT(workspaceId) DO UPDATE SET data=excluded.data").run(args.workspaceId, JSON.stringify(state));
      return state;
    });
  }
}
