import { z } from "zod";

export const id = z.string().min(1).max(140);
export const text = z.string().trim().min(1).max(3000);
export const workspaceRef = z.object({ workspaceId: id });
export const sourceRef = workspaceRef.extend({ sourceId: id, version: id.optional() });
const anchor = sourceRef.extend({ version: id, sectionId: id, passage: text });
export const evidence = z.array(anchor).min(1).max(5);
export const payloads = {
  create_workspace: z.object({ title: z.string().trim().min(1).max(100), objective: z.string().trim().max(3000).default("") }),
  import_source: z.object({ url: z.url({ protocol: /^https?$/ }).max(2048) }),
  follow_link: z.object({ sourceId: id, version: id, linkId: id }),
  save_highlight: anchor.omit({ workspaceId: true }).extend({ note: text.optional() }),
  save_question: z.object({ sourceId: id.optional(), version: id.optional(), sectionId: id.optional(), text, passage: text.optional() }),
  save_finding: z.object({ text, evidence }),
  save_hypothesis: z.object({ text, evidence }),
  save_learning_attempt: z.object({ text, answer: text, feedback: text.optional() }),
};
export type Operation = keyof typeof payloads;
export const previewInput = z.object({
  workspaceId: id.optional(),
  operation: z.enum(["create_workspace", "import_source", "follow_link", "save_highlight", "save_question", "save_finding", "save_hypothesis", "save_learning_attempt"]),
  payload: z.record(z.string(), z.unknown()),
});
export type PreviewInput = z.infer<typeof previewInput>;
export const readingInput = workspaceRef.extend({
  action: z.enum(["enable", "pause", "delete", "save"]),
  sourceId: id.optional(), version: id.optional(), sectionId: id.optional(),
  position: z.number().min(0).max(1).optional(), activeSeconds: z.number().int().min(0).max(60).optional(),
});
export type ReadingInput = z.infer<typeof readingInput>;
export const workspaceSchema = z.object({
  id, title: z.string(), objective: z.string(), version: z.number().int(),
  createdAt: z.string(), updatedAt: z.string(), status: z.literal("active"),
});
export const sourceSchema = z.object({
  id, workspaceId: id, title: z.string(), canonicalUrl: z.string(), type: z.string(), status: z.string(), version: id,
});
export class ResearchError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}
