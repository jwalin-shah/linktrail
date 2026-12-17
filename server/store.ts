import { createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { payloads, ResearchError, type importResultSchema, type InterviewBrief, type Operation, type PreviewInput, type Reading, type ReadingInput, sourceShortlist, workspaceSchema } from "./contracts.js";
import { retrieveSource, RetrievalError, type RetrievedSource } from "./retrieval.js";

type Workspace = z.infer<typeof workspaceSchema>;
type Source = RetrievedSource & { id: string; workspaceId: string };
type Anchor = { workspaceId: string; sourceId: string; version: string; sectionId: string; passage: string };
type Receipt = { workspaceId: string; sourceId?: string; version?: string; entryId?: string; imports?: z.infer<typeof importResultSchema>[] };
type Pending = { workspaceId: string | null; expected: number | null; operation: Operation; payload: string; receipt: string | null; expires: number };
type Origin = { sourceId: string; version: string; linkId: string; url: string; type: string; context: string; sectionId: string; depth: number };
type Shortlist = z.infer<typeof sourceShortlist>;
type FetchedSource = { url: string; source?: RetrievedSource; message?: string; retryable?: boolean };

const now = () => new Date().toISOString();
const parse = <T>(value: unknown) => JSON.parse(String(value)) as T;
const normalize = (value: string) => value.replace(/\s+/g, " ").trim();
function uniqueSources(sources: Shortlist) {
  const unique = new Map<string, Shortlist[number]>();
  for (const item of sources) {
    const url = new URL(item.url);
    url.hash = "";
    if (!unique.has(url.href)) unique.set(url.href, { ...item, url: url.href });
  }
  return [...unique.values()];
}
export function summarize({ id, workspaceId, title, canonicalUrl, type, status, version }: Source) {
  return { id, workspaceId, title, canonicalUrl, type, status, version };
}

const interviewRubric: InterviewBrief["interview_rubric"] = [
  { dimension: "problem_framing", question: "What user or operational problem matters, and what measurable outcome defines success?",
    strong_answer_signals: ["Identifies the user, constraints, and baseline before proposing a solution.", "Separates known requirements from assumptions and open questions."],
    evidence_required: "Cite the source revision and passage behind each material requirement." },
  { dimension: "architecture_dataflow", question: "How do inputs, state, trust boundaries, outputs, and persistence move through your design?",
    strong_answer_signals: ["Traces an end-to-end dataflow with explicit ownership and trust boundaries.", "Explains where validation, authorization, and durable state belong."],
    evidence_required: "Connect each architectural claim to a source passage or label it as a design assumption." },
  { dimension: "decisions_tradeoffs", question: "Which alternatives did you reject, and which constraints made your choice preferable?",
    strong_answer_signals: ["Compares viable alternatives using explicit cost, reliability, security, and operability criteria.", "Names the conditions that would change the decision."],
    evidence_required: "Distinguish source-backed constraints from personal engineering judgment." },
  { dimension: "failure_reasoning", question: "How would you detect, isolate, contain, and explain a realistic failure?",
    strong_answer_signals: ["Proposes observable failure signals and a bounded diagnostic sequence.", "Considers stale state, retries, partial completion, and misleading success signals."],
    evidence_required: "Use the postmortem fields and cite evidence for the failure model without inventing incidents." },
  { dimension: "evidence_ownership", question: "What did you personally verify, own, and change, and how can another person audit it?",
    strong_answer_signals: ["Separates individual actions from team contributions and source claims.", "Uses immutable revision and passage provenance and identifies unverified claims."],
    evidence_required: "Every quotation must retain its source_id, revision, section_id, and passage SHA-256." },
  { dimension: "remediation", question: "What fix, regression check, and follow-up would prevent the same failure from recurring?",
    strong_answer_signals: ["Defines containment, corrective action, verification, and prevention separately.", "Assigns an observable completion check and preserves remaining uncertainty."],
    evidence_required: "Tie remediation to the diagnosed cause and cite the drill artifacts and source refs used." },
];

const failurePostmortemFields: InterviewBrief["failure_postmortem"]["fields"] = [
  { name: "incident_summary", type: "string", required: true, prompt: "Describe the observed failure without presenting a hypothetical as a real incident." },
  { name: "impact", type: "string", required: true, prompt: "State affected users, workflows, duration, and how impact was measured." },
  { name: "timeline", type: "string[]", required: true, prompt: "List detection, diagnosis, containment, recovery, and verification events in order." },
  { name: "detection_signal", type: "string", required: true, prompt: "Identify the observation that distinguished failure from apparent success." },
  { name: "root_cause", type: "string", required: true, prompt: "Explain the causal mechanism and the evidence that supports it." },
  { name: "contributing_factors", type: "string[]", required: false, prompt: "Record conditions that enabled or amplified the failure." },
  { name: "containment", type: "string", required: true, prompt: "Describe how further damage was bounded before the permanent fix." },
  { name: "corrective_action", type: "string", required: true, prompt: "Describe the change that removed or controlled the root cause." },
  { name: "regression_verification", type: "string[]", required: true, prompt: "List reproducible checks that prove recovery and guard against recurrence." },
  { name: "preventive_actions", type: "string[]", required: true, prompt: "List follow-up controls, owners, and observable completion criteria." },
  { name: "evidence_refs", type: "source_ref[]", required: true, prompt: "Attach immutable source revisions and passage hashes supporting the analysis." },
  { name: "rubric_gaps", type: "rubric_dimension[]", required: false, prompt: "Name interview dimensions that still need practice or evidence." },
  { name: "open_questions", type: "string[]", required: false, prompt: "Preserve uncertainties and identify what observation would resolve them." },
];

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}
function interviewPassage(value: string) {
  const passage = normalize(value);
  if (passage.length <= 1600) return passage;
  const boundary = passage.lastIndexOf(" ", 1600);
  return passage.slice(0, boundary >= 1200 ? boundary : 1600);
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
      CREATE TABLE IF NOT EXISTS publicImportPolicy (
        workspaceId TEXT PRIMARY KEY REFERENCES workspace(id), authorization TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS publicImportDefault (
        owner TEXT PRIMARY KEY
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
    const autoImportDefault = this.publicImportDefault(owner);
    if (!workspace) return { workspace, workspaces, sources: [], relationships: [], entries: [], reading: null, autoImport: false, autoImportDefault };
    return {
      workspace, workspaces,
      sources: this.db.prepare(`SELECT s.id, s.workspaceId, s.canonicalUrl, s.version,
        json_extract(r.data, '$.title') AS title, json_extract(r.data, '$.type') AS type, json_extract(r.data, '$.status') AS status
        FROM source s JOIN revision r ON r.sourceId=s.id AND r.version=s.version WHERE s.workspaceId=? ORDER BY s.rowid`)
        .all(workspace.id) as ReturnType<typeof summarize>[],
      relationships: this.db.prepare("SELECT sourceId,version,linkId,targetId,url,type,context,sectionId FROM relationship WHERE workspaceId=? ORDER BY rowid").all(workspace.id),
      entries: this.db.prepare("SELECT data FROM entry WHERE workspaceId=? ORDER BY rowid DESC LIMIT 100").all(workspace.id).map((row) => parse<Record<string, unknown>>(row.data)),
      reading: this.reading(owner, workspace.id),
      autoImport: Boolean(this.importAuthorization(workspace.id)),
      autoImportDefault,
    };
  }
  private importAuthorization(workspaceId: string) {
    return this.db.prepare("SELECT authorization FROM publicImportPolicy WHERE workspaceId=?").get(workspaceId)?.authorization;
  }
  setPublicImportPolicy(owner: string, workspaceId: string, enabled: boolean) {
    this.workspace(owner, workspaceId);
    if (enabled) {
      this.db.prepare("INSERT OR IGNORE INTO publicImportPolicy VALUES(?,?)").run(workspaceId, randomUUID());
    } else this.db.prepare("DELETE FROM publicImportPolicy WHERE workspaceId=?").run(workspaceId);
    return { autoImport: enabled };
  }
  private publicImportDefault(owner: string) {
    return Boolean(this.db.prepare("SELECT 1 FROM publicImportDefault WHERE owner=?").get(owner));
  }
  setPublicImportDefault(owner: string, enabled: boolean) {
    if (enabled) this.db.prepare("INSERT OR IGNORE INTO publicImportDefault VALUES(?)").run(owner);
    else this.db.prepare("DELETE FROM publicImportDefault WHERE owner=?").run(owner);
    return { autoImportDefault: enabled };
  }
  async importPublicSources(owner: string, workspaceId: string, sources: Shortlist) {
    this.workspace(owner, workspaceId);
    const authorization = this.importAuthorization(workspaceId);
    if (!authorization) throw new ResearchError("IMPORT_REVIEW_REQUIRED", "Automatic public imports are off. Prepare one source review instead.");
    const fetched = await this.fetchShortlist(uniqueSources(sourceShortlist.parse(sources)));
    return this.atomic(() => {
      this.workspace(owner, workspaceId);
      if (this.importAuthorization(workspaceId) !== authorization) {
        throw new ResearchError("IMPORT_REVIEW_REQUIRED", "Automatic import permission changed. Review the source shortlist before saving.");
      }
      const imports = this.saveShortlist(workspaceId, fetched, true);
      if (imports.some(({ status }) => status === "saved" || status === "external")) {
        this.db.prepare("UPDATE workspace SET version=version+1,updatedAt=? WHERE id=?").run(now(), workspaceId);
      }
      return { workspaceId, imports };
    });
  }
  source(owner: string, workspaceId: string, sourceId: string, version?: string): Source {
    this.workspace(owner, workspaceId);
    const row = this.db.prepare("SELECT r.data FROM source s JOIN revision r ON r.sourceId=s.id AND r.version=COALESCE(?,s.version) WHERE s.workspaceId=? AND s.id=?")
      .get(version ?? null, workspaceId, sourceId);
    if (!row) throw new ResearchError("NOT_FOUND", "This source or revision is unavailable.");
    return parse<Source>(row.data);
  }
  readerAsset(owner: string, workspaceId: string, sourceId: string, version: string, assetId: string, start: number, span: number) {
    this.workspace(owner, workspaceId);
    const row = this.db.prepare(`SELECT json_extract(asset.value, '$.mime') AS mime,
      length(json_extract(asset.value, '$.base64')) AS encodedLength,
      substr(json_extract(asset.value, '$.base64'), -2) AS tail,
      substr(json_extract(asset.value, '$.base64'), ?, ?) AS chunk
      FROM source s JOIN revision r ON r.sourceId=s.id AND r.version=?
      JOIN json_each(r.data, '$.assets') AS asset
      WHERE s.workspaceId=? AND s.id=? AND json_extract(asset.value, '$.id')=?`)
      .get(start + 1, span, version, workspaceId, sourceId, assetId);
    if (!row || typeof row.chunk !== "string" || !row.chunk) throw new ResearchError("NOT_FOUND", "This reader asset is unavailable.");
    const encodedLength = Number(row.encodedLength);
    const tail = String(row.tail);
    const totalBytes = encodedLength / 4 * 3 - (tail === "==" ? 2 : tail.endsWith("=") ? 1 : 0);
    return { mime: String(row.mime), data: row.chunk, count: Math.ceil(encodedLength / span), totalBytes };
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
  prepareInterviewBrief(owner: string, workspaceId: string, requestedSourceIds?: string[]): InterviewBrief {
    const workspace = this.workspace(owner, workspaceId);
    const current = this.db.prepare("SELECT id,version FROM source WHERE workspaceId=? ORDER BY rowid LIMIT 5")
      .all(workspaceId) as { id: string; version: string }[];
    const requested = requestedSourceIds ? [...new Set(requestedSourceIds)] : current.map(({ id }) => id);
    const sourceRefs: InterviewBrief["source_refs"] = requested.map((sourceId) => {
      const source = this.source(owner, workspaceId, sourceId);
      const revision = this.db.prepare("SELECT data FROM revision WHERE sourceId=? AND version=?").get(source.id, source.version);
      if (!revision) throw new ResearchError("NOT_FOUND", "This source revision is unavailable.");
      return {
        source_id: source.id, workspace_id: workspaceId, title: source.title, status: source.status,
        original_url: source.originalUrl, canonical_url: source.canonicalUrl, retrieved_at: source.retrievedAt,
        revision: source.version, sha256: sha256(String(revision.data)),
        passages: source.sections.filter(({ text }) => normalize(text)).slice(0, 3).map((section) => {
          const passage = interviewPassage(section.text);
          return {
            section_id: section.id, heading: section.heading, anchor: section.anchor,
            ...(section.page ? { page: section.page.number } : {}), passage, sha256: sha256(passage),
          };
        }),
      };
    });
    const sourceRefIds = sourceRefs.map(({ source_id, revision }) => `${source_id}@${revision}`);
    const drills: InterviewBrief["learning_os_drill_handoff"]["drills"] = [
      { drill_id: "evidence-dataflow", title: "Build an immutable evidence validator",
        task: "Implement a small WASI-compatible validator that rejects a passage when its revision or SHA-256 differs from its source ref. Include tests for stale revisions and tampered passages, then explain the dataflow and rejected alternatives.",
        rubric_dimensions: ["problem_framing", "architecture_dataflow", "decisions_tradeoffs", "evidence_ownership"],
        source_ref_ids: sourceRefIds, expected_artifacts: ["implementation", "unit_tests", "decision_note"] },
      { drill_id: "failure-remediation", title: "Exercise failure containment and an auditable fix",
        task: "Implement an idempotent remediation runner with an injected failure, bounded retry, and regression checks. Complete the supplied failure_postmortem without inventing observed impact or evidence.",
        rubric_dimensions: ["failure_reasoning", "evidence_ownership", "remediation"],
        source_ref_ids: sourceRefIds, expected_artifacts: ["implementation", "failure_tests", "failure_postmortem"] },
    ];
    const sessionDigest = sha256(JSON.stringify({
      schema: "linktrail.interview_session.v1", workspaceId, workspaceVersion: workspace.version,
      objective: workspace.objective,
      sources: sourceRefs.map(({ source_id, revision, sha256: revisionHash, passages }) => ({
        source_id, revision, revisionHash, passages: passages.map(({ section_id, sha256: passageHash }) => ({ section_id, passageHash })),
      })),
    }));
    return {
      schema_version: "linktrail.interview_session.v1", session_id: `interview-${sessionDigest}`,
      workspace_id: workspaceId, workspace_title: workspace.title, objective: workspace.objective,
      source_refs: sourceRefs, interview_rubric: interviewRubric,
      failure_postmortem: { template_version: "failure_postmortem.v1", fields: failurePostmortemFields },
      learning_os_drill_handoff: {
        contract_version: "learning_os.drill_handoff.v1", target: "Learning OS", runtime: "WASI", bridge: "ChatGPT",
        transfer: "structured_content", persistence: "explicit_external_handoff",
        required_provenance: ["source_refs[].revision", "source_refs[].sha256", "source_refs[].passages[].section_id", "source_refs[].passages[].sha256"],
        source_ref_ids: sourceRefIds, drills,
        lifeops_checkpoints: [
          { checkpoint_id: "interview-evidence-review", after_drill_id: "evidence-dataflow",
            action: "Attach the implementation, tests, decision note, and cited source refs to the interview preparation plan.",
            evidence: "source_ref_id + passage_sha256 + drill_artifacts" },
          { checkpoint_id: "interview-remediation-review", after_drill_id: "failure-remediation",
            action: "Review the failure postmortem and schedule practice for any remaining rubric gaps.",
            evidence: "completed_postmortem + rubric_gaps + regression_results" },
        ],
      },
    };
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
    return this.makePreview(owner, input);
  }
  private makePreview(owner: string, input: PreviewInput, replaces?: string) {
    const { operation } = input;
    const parsed = payloads[operation].parse(input.payload);
    const payload = operation === "save_conversation_brief" && input.payload.requestId
      ? { ...parsed, requestId: input.payload.requestId }
      : parsed;
    const batch = operation === "import_sources" ? payloads.import_sources.parse(payload) : undefined;
    if (batch && (input.workspaceId ? batch.title !== undefined || batch.objective !== undefined : !batch.title)) {
      throw new ResearchError("INVALID_ARGUMENT", "Choose an existing workspace or provide a title for a new one.");
    }
    if (batch) batch.sources = uniqueSources(batch.sources);
    let changes = batch ?? payload;
    const workspace = operation === "create_workspace" || (batch && !input.workspaceId) ? null : this.workspace(owner, input.workspaceId ?? "");
    const token = randomUUID();
    const expires = Date.now() + 15 * 60_000;
    const where = workspace ? ` in ${workspace.title}` : "";
    let summary = "";
    switch (operation) {
      case "create_workspace": summary = `Create “${payloads.create_workspace.parse(payload).title}”`; break;
      case "import_source": summary = `Retrieve and save ${payloads.import_source.parse(payload).url}${where}`; break;
      case "import_sources": summary = `Review ${batch!.sources.length} source(s) ${workspace ? where.trim() : `and create “${batch!.title}”`}`; break;
      case "follow_link": {
        const url = this.origin(owner, workspace!.id, payloads.follow_link.parse(payload)).url;
        summary = `Open and record ${url}${where}`;
        changes = { ...payload, url };
        break;
      }
      default: summary = `Save ${operation.replace("save_", "").replaceAll("_", " ")}${where}`;
    }
    this.atomic(() => {
      if (replaces) {
        const removed = this.db.prepare("DELETE FROM pending WHERE token=? AND owner=? AND receipt IS NULL AND expires>=?")
          .run(replaces, owner, Date.now());
        if (!removed.changes) throw new ResearchError("PREVIEW_EXPIRED", "This preview is unavailable or expired.");
      }
      this.db.prepare("DELETE FROM pending WHERE expires < ? AND receipt IS NULL").run(Date.now());
      if (Number(this.db.prepare("SELECT count(*) AS n FROM pending WHERE owner=? AND receipt IS NULL").get(owner)?.n) >= 100) {
        throw new ResearchError("PENDING_LIMIT", "There are too many pending changes. Wait for older previews to expire.");
      }
      this.db.prepare("INSERT INTO pending(token,owner,workspaceId,expected,operation,payload,expires) VALUES(?,?,?,?,?,?,?)")
        .run(token, owner, workspace?.id ?? null, workspace?.version ?? null, operation, JSON.stringify(changes), expires);
    });
    return { token, operation, summary, changes, expiresAt: new Date(expires).toISOString(),
      ...(workspace ? { workspaceId: workspace.id, workspaceTitle: workspace.title } : {}) };
  }
  listPreviews(owner: string, offset: number) {
    const filter = `FROM pending p LEFT JOIN workspace w ON w.id=p.workspaceId AND w.owner=p.owner
      WHERE p.owner=? AND p.receipt IS NULL AND p.expires>=? AND (p.workspaceId IS NULL OR w.id IS NOT NULL)`;
    const timestamp = Date.now();
    const rows = this.db.prepare(`SELECT p.*, w.title AS workspaceTitle, w.version AS currentVersion
      ${filter} ORDER BY p.rowid DESC LIMIT 20 OFFSET ?`).all(owner, timestamp, offset) as (Pending & {
        token: string; workspaceTitle: string | null; currentVersion: number | null;
      })[];
    const reviews = rows.map((row) => ({
      token: row.token, operation: row.operation, summary: row.operation.replaceAll("_", " "),
      changes: parse<PreviewInput["payload"]>(row.payload), expiresAt: new Date(row.expires).toISOString(),
      ...(row.workspaceId ? { workspaceId: row.workspaceId, workspaceTitle: row.workspaceTitle! } : {}),
      stale: Boolean(row.workspaceId && row.expected !== row.currentVersion),
    }));
    return { reviews, total: Number(this.db.prepare(`SELECT count(*) AS n ${filter}`).get(owner, timestamp)?.n) };
  }
  refreshPreview(owner: string, token: string) {
    const item = this.db.prepare("SELECT workspaceId,expected,operation,payload,receipt,expires FROM pending WHERE token=? AND owner=?")
      .get(token, owner) as Pending | undefined;
    if (!item?.workspaceId || item.receipt || item.expires < Date.now()) throw new ResearchError("PREVIEW_EXPIRED", "This preview is unavailable or expired.");
    if (this.workspace(owner, item.workspaceId).version === item.expected) {
      throw new ResearchError("INVALID_ARGUMENT", "This review is current. Reopen it to continue.");
    }
    return this.makePreview(owner, {
      workspaceId: item.workspaceId, operation: item.operation, payload: parse<PreviewInput["payload"]>(item.payload),
    }, token);
  }
  private createWorkspace(owner: string, title: string, objective: string) {
    const id = randomUUID();
    const stamp = now();
    this.db.prepare("INSERT INTO workspace(id,owner,title,objective,createdAt,updatedAt) VALUES(?,?,?,?,?,?)").run(id, owner, title, objective, stamp, stamp);
    if (this.publicImportDefault(owner)) this.setPublicImportPolicy(owner, id, true);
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
    const fetched = batch && await this.fetchShortlist(batch.sources);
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
        result = { workspaceId: target, imports: this.saveShortlist(target, fetched) };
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
  private fetchShortlist(sources: Shortlist): Promise<FetchedSource[]> {
    return Promise.all(sources.map(async ({ url }) => {
      try { return { url, source: await this.retrieve(url) }; }
      catch (error) {
        if (!(error instanceof RetrievalError)) throw error;
        return { url, message: error.message, retryable: ["timeout", "busy", "unavailable"].includes(error.code) };
      }
    }));
  }
  private saveShortlist(workspaceId: string, fetched: FetchedSource[], addOnly = false): NonNullable<Receipt["imports"]> {
    const saved = new Map<string, Source>();
    return fetched.map(({ url, source, message, retryable }) => {
      if (!source) return { url, status: "failed", message: message ?? "This source could not be retrieved.", ...(retryable ? { retryable } : {}) };
      if (addOnly) {
        const existing = this.db.prepare("SELECT id FROM source WHERE workspaceId=? AND canonicalUrl=?").get(workspaceId, source.canonicalUrl);
        if (existing) return { url, status: "already_saved", sourceId: String(existing.id) };
      }
      try {
        const record = saved.get(source.canonicalUrl) ?? this.saveSource(workspaceId, source);
        saved.set(source.canonicalUrl, record);
        return { url, status: record.status === "external" ? "external" : "saved", sourceId: record.id,
          ...(record.message ? { message: record.message } : {}) };
      } catch (error) {
        if (!(error instanceof ResearchError) || error.code !== "SOURCE_LIMIT") throw error;
        return { url, status: "failed", message: error.message };
      }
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
