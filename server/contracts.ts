import { z } from "zod";

export const id = z.string().min(1).max(140);
export const text = z.string().trim().min(1).max(3000);
export const workspaceRef = z.object({ workspaceId: id });
export const sourceRef = workspaceRef.extend({ sourceId: id, version: id.optional() });
const anchor = sourceRef.extend({ version: id, sectionId: id, passage: text });
export const evidence = z.array(anchor).min(1).max(5);
const conversationUrl = z.string().regex(
  /^https:\/\/chatgpt\.com\/c\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i,
  "Use the original ChatGPT conversation URL.",
);
const listedSource = z.object({
  url: z.url({ protocol: /^https?$/ }).max(2048),
  reason: z.string().trim().min(1).max(300),
});
export const sourceShortlist = z.array(listedSource).min(1).max(5);
export const payloads = {
  create_workspace: z.object({ title: z.string().trim().min(1).max(100), objective: z.string().trim().max(3000).default("") }),
  import_source: z.object({ url: z.url({ protocol: /^https?$/ }).max(2048) }),
  import_sources: z.object({
    sources: sourceShortlist,
    title: z.string().trim().min(1).max(100).optional(),
    objective: z.string().trim().max(3000).optional(),
  }),
  follow_link: z.object({ sourceId: id, version: id, linkId: id }),
  save_highlight: anchor.omit({ workspaceId: true }).extend({ note: text.optional() }),
  save_question: z.object({ sourceId: id.optional(), version: id.optional(), sectionId: id.optional(), text, passage: text.optional() }),
  save_finding: z.object({ text, evidence }),
  save_hypothesis: z.object({ text, evidence }),
  save_learning_attempt: z.object({ text, answer: text, feedback: text.optional(), evidence: evidence.optional() }),
  save_conversation_brief: z.object({
    title: z.string().trim().min(1).max(100),
    text,
    nextQuestion: text.optional(),
    conversationUrl: conversationUrl.optional(),
    evidence: evidence.optional(),
  }),
};
export type Operation = keyof typeof payloads;
export const writeOperation = z.enum(["create_workspace", "import_source", "import_sources", "follow_link", "save_highlight", "save_question", "save_finding", "save_hypothesis", "save_learning_attempt", "save_conversation_brief"]);
export const previewChangesSchema = z.object({
  title: payloads.create_workspace.shape.title.optional(),
  objective: z.string().max(3000).optional(),
  url: payloads.import_source.shape.url.optional(),
  sources: payloads.import_sources.shape.sources.optional(),
  sourceId: id.optional(), version: id.optional(), linkId: id.optional(), sectionId: id.optional(),
  text: text.optional(), passage: text.optional(), note: text.optional(),
  answer: text.optional(), feedback: text.optional(), evidence: evidence.optional(),
  nextQuestion: text.optional(), conversationUrl: conversationUrl.optional(),
  requestId: z.string().uuid().optional(),
});
export const previewInput = z.object({
  workspaceId: id.optional(),
  operation: writeOperation,
  payload: previewChangesSchema,
});
export type PreviewInput = z.infer<typeof previewInput>;
export const writePreviewSchema = z.object({
  token: id, operation: writeOperation, summary: z.string(), changes: previewChangesSchema, expiresAt: z.string(),
  workspaceId: id.optional(), workspaceTitle: z.string().optional(),
});
export const importResultSchema = z.object({
  url: z.string(), status: z.enum(["saved", "external", "already_saved", "failed"]),
  sourceId: id.optional(), message: z.string().optional(),
  retryable: z.boolean().optional(),
});
export const readingInput = workspaceRef.extend({
  action: z.enum(["enable", "pause", "delete", "save"]),
  sourceId: id.optional(), version: id.optional(), sectionId: id.optional(),
  position: z.number().min(0).max(1).optional(), activeSeconds: z.number().int().min(0).max(60).optional(),
  eventId: id.optional(), trackingId: id.optional(),
});
export type ReadingInput = z.infer<typeof readingInput>;
export const readingSchema = z.object({
  enabled: z.boolean(),
  trackingId: id.optional(),
  sourceId: id.optional(), version: id.optional(), sectionId: id.optional(),
  position: z.number().min(0).max(1).optional(), activeSeconds: z.number().int().nonnegative().optional(),
  revisitedSections: z.array(z.string()).optional(),
});
export type Reading = z.infer<typeof readingSchema>;
export const workspaceSchema = z.object({
  id, title: z.string(), objective: z.string(), version: z.number().int(),
  createdAt: z.string(), updatedAt: z.string(), status: z.literal("active"),
});
export const sourceSchema = z.object({
  id, workspaceId: id, title: z.string(), canonicalUrl: z.string(), type: z.string(), status: z.string(), version: id,
});
export const passageSchema = anchor.extend({
  title: z.string(), url: z.string(), heading: z.string(), anchor: z.string(), context: z.string(),
});
export const relationshipSchema = z.object({
  sourceId: id, version: id, linkId: id, targetId: id, url: z.string(), type: z.string(),
  context: z.string(), sectionId: id,
});
export const entrySchema = z.object({
  id, kind: z.string(), createdAt: z.string(), text: z.string().optional(), note: z.string().optional(),
  title: z.string().optional(), nextQuestion: z.string().optional(), conversationUrl: conversationUrl.optional(),
  answer: z.string().optional(), feedback: z.string().optional(), status: z.string().optional(),
  objective: z.string().optional(), reviewStatus: z.string().optional(), confidence: z.string().optional(),
  sourceId: id.optional(), version: id.optional(), sectionId: id.optional(),
  evidence: z.array(passageSchema).optional(),
});
export const sourceLinkSchema = z.object({
  id, url: z.string(), label: z.string(), sectionId: id, context: z.string(),
  type: z.enum(["link", "citation"]), provenance: z.enum(["hyperlink", "media"]),
});
export const searchMatchSchema = z.object({
  workspaceId: id, sourceId: id, version: id, sectionId: id, heading: z.string(),
  excerpt: z.string(), workspaceTitle: z.string(), url: z.string(),
});
export const interviewDimensionSchema = z.enum([
  "problem_framing", "architecture_dataflow", "decisions_tradeoffs",
  "failure_reasoning", "evidence_ownership", "remediation",
]);
const interviewSourceRefSchema = z.object({
  source_id: id, workspace_id: id, title: z.string(), status: z.string(),
  original_url: z.string(), canonical_url: z.string(), retrieved_at: z.string(),
  revision: id, sha256: z.string().regex(/^[0-9a-f]{64}$/),
  passages: z.array(z.object({
    section_id: id, heading: z.string(), anchor: z.string(), page: z.number().int().optional(),
    passage: z.string(), sha256: z.string().regex(/^[0-9a-f]{64}$/),
  })),
});
const sourceRefIds = z.array(z.string());
export const interviewBriefSchema = z.object({
  schema_version: z.literal("linktrail.interview_session.v1"),
  session_id: z.string(), workspace_id: id, workspace_title: z.string(), objective: z.string(),
  source_refs: z.array(interviewSourceRefSchema),
  interview_rubric: z.array(z.object({
    dimension: interviewDimensionSchema, question: z.string(),
    strong_answer_signals: z.array(z.string()), evidence_required: z.string(),
  })).length(6),
  failure_postmortem: z.object({
    template_version: z.literal("failure_postmortem.v1"),
    fields: z.array(z.object({
      name: z.string(), type: z.enum(["string", "string[]", "source_ref[]", "rubric_dimension[]"]),
      required: z.boolean(), prompt: z.string(),
    })),
  }),
  learning_os_drill_handoff: z.object({
    contract_version: z.literal("learning_os.drill_handoff.v1"),
    target: z.literal("Learning OS"), runtime: z.literal("WASI"), bridge: z.literal("ChatGPT"),
    transfer: z.literal("structured_content"), persistence: z.literal("explicit_external_handoff"),
    required_provenance: z.array(z.string()), source_ref_ids: sourceRefIds,
    drills: z.array(z.object({
      drill_id: z.string(), title: z.string(), task: z.string(),
      rubric_dimensions: z.array(interviewDimensionSchema), source_ref_ids: sourceRefIds,
      expected_artifacts: z.array(z.string()),
    })),
    lifeops_checkpoints: z.array(z.object({
      checkpoint_id: z.string(), after_drill_id: z.string(), action: z.string(), evidence: z.string(),
    })),
  }),
});
export type InterviewBrief = z.infer<typeof interviewBriefSchema>;
export class ResearchError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}
