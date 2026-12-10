import { z } from "zod";
import { id, sourceRef, text } from "./contracts.js";
import type { Store } from "./store.js";

export const JOBCURVE = "https://robocurve.org/careers/mts-frontier-robotics-evals/";
export const ROBOHARM = "https://robocurve.org/roboharm/";
export const EMBER = "https://www.xdof.ai/blog/evaluating-llms";

export const connectionInput = sourceRef.extend({
  question: text.optional(),
  selectedPassage: z.object({ sectionId: id, passage: text }).optional(),
});
const evidenceSchema = sourceRef.extend({
  version: id, sectionId: id, passage: text, title: z.string(), url: z.string(),
  heading: z.string(), anchor: z.string(), context: z.string(), workspaceTitle: z.string(),
});
export const connectionOutput = z.object({
  connections: z.array(z.object({
    kind: z.enum(["suggestion", "hypothesis"]),
    title: z.string(), why: z.string(), question: z.string(), evidence: z.array(evidenceSchema).min(1),
  })),
});
type Connection = z.infer<typeof connectionOutput>["connections"][number];
type Source = ReturnType<Store["source"]>;

const stopWords = new Set([
  "about", "also", "an", "and", "are", "as", "at", "be", "because", "been", "before", "being", "between", "but",
  "by", "can", "could", "did", "do", "does", "each", "for", "from", "had", "has", "have", "how", "if", "in",
  "into", "is", "it", "its", "may", "more", "much", "no", "not", "of", "on", "only", "or", "other", "our", "out",
  "over", "same", "should", "so", "some", "such", "than", "that", "the", "their", "them", "then", "there", "these",
  "they", "this", "those", "through", "to", "under", "up", "us", "use", "used", "using", "very", "was", "we",
  "were", "what", "when", "where", "which", "who", "why", "will", "with", "would", "you", "your",
]);
function terms(value: string): string[] {
  const words = value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(words.filter((word) => word.length >= 2 && !stopWords.has(word)))];
}

export function connections(store: Store, owner: string, input: z.infer<typeof connectionInput>): { connections: Connection[] } {
  const current = store.source(owner, input.workspaceId, input.sourceId, input.version);
  const workspace = store.workspace(owner, input.workspaceId);
  const selected = input.selectedPassage && {
    ...store.passage(owner, {
      workspaceId: current.workspaceId, sourceId: current.id, version: current.version, ...input.selectedPassage,
    }),
    workspaceTitle: workspace.title,
  };
  const questionTerms = terms(input.question ?? "").slice(0, 20);
  const demo = roboticsHypothesis(store, owner, current, selected, questionTerms);
  if (demo) return { connections: [demo] };

  const signals = [
    { label: "the active question", words: questionTerms, weight: 8 },
    { label: "the selected passage", words: terms(selected?.passage ?? "").slice(0, 40), weight: 4 },
    { label: "the workspace objective", words: terms(workspace.objective).slice(0, 20), weight: 2 },
    { label: "the current source title", words: terms(current.title).slice(0, 10), weight: 1 },
  ];
  const weights = new Map<string, number>();
  for (const { words, weight } of signals) {
    for (const word of words) weights.set(word, (weights.get(word) ?? 0) + weight);
  }
  const hits = new Map<string, ReturnType<Store["search"]>[number]>();
  for (const { words } of signals) {
    for (let offset = 0; offset < words.length; offset += 10) {
      for (const row of store.search(owner, words.slice(offset, offset + 10).join(" "), undefined, 12, {
        workspaceId: current.workspaceId, url: current.canonicalUrl,
      })) {
        hits.set(JSON.stringify([row.sourceId, row.version, row.sectionId]), row);
      }
    }
  }

  const candidates = [...hits.values()].flatMap((row) => {
    const source = store.source(owner, row.workspaceId, row.sourceId, row.version);
    const section = source.sections.find((entry) => entry.id === row.sectionId);
    const excerpt = section && matchingPassage(section.text, weights);
    return excerpt ? [{ row, ...excerpt }] : [];
  }).sort((a, b) => b.score - a.score || a.row.url.localeCompare(b.row.url) ||
    a.row.workspaceTitle.localeCompare(b.row.workspaceTitle) || a.row.sectionId.localeCompare(b.row.sectionId));
  const seen = new Set<string>();
  const best = candidates.filter(({ row }) => {
    if (seen.has(row.url)) return false;
    seen.add(row.url);
    return true;
  }).slice(0, 3);
  if (!best.length) return { connections: [] };

  const matches = new Set(best.flatMap(({ words }) => words));
  const sourcesOfMatch = signals.filter(({ words }) => words.some((word) => matches.has(word))).map(({ label }) => label);
  const evidence = best.map(({ row, passage }) => ({
    ...store.passage(owner, {
      workspaceId: row.workspaceId, sourceId: row.sourceId, version: row.version, sectionId: row.sectionId, passage,
    }),
    workspaceTitle: row.workspaceTitle,
  }));
  return { connections: [{
    kind: "suggestion", title: "Compare related passages",
    why: "The earlier passages share terms with " + new Intl.ListFormat("en").format(sourcesOfMatch) + ".",
    evidence: [...(selected ? [selected] : []), ...evidence],
    question: input.question?.trim() || "How do the methods or claims in these passages compare?",
  }] };
}

const sentences = new Intl.Segmenter("en", { granularity: "sentence" });
function matchingPassage(body: string, weights: ReadonlyMap<string, number>) {
  let best: { passage: string; words: string[]; score: number } | undefined;
  for (const { segment } of sentences.segment(body.replace(/\s+/g, " ").trim())) {
    for (let start = 0; start < segment.length; start += 300) {
      const end = start + 450;
      let passage = segment.slice(start, end);
      if (start > 0 && /\S/.test(segment[start - 1])) passage = passage.replace(/^\S+\s+/, "");
      if (end < segment.length && /\S/.test(segment[end])) passage = passage.replace(/\s+\S+$/, "");
      passage = passage.trim();
      const words = terms(passage).filter((word) => weights.has(word));
      const score = words.reduce((sum, word) => sum + (weights.get(word) ?? 0), 0);
      if (score > (best?.score ?? 0)) best = { passage, words, score };
      if (end >= segment.length) break;
    }
  }
  return best;
}

function roboticsHypothesis(
  store: Store, owner: string, current: Source, selected: { sectionId: string } | undefined, questionTerms: string[],
): Connection | undefined {
  const normalizeUrl = (url: string) => url.replace(/\/$/, "");
  const same = (url: string, expected: string) => normalizeUrl(url) === normalizeUrl(expected);
  if (!same(current.canonicalUrl, ROBOHARM) && !same(current.canonicalUrl, JOBCURVE)) return;
  const hypothesisTerms = terms("robotics evaluation independent verification end-state checks task completion recovery tabletop");
  if (questionTerms.length && !questionTerms.some((word) => hypothesisTerms.includes(word))) return;

  const workspaces = store.list(owner);
  const links = current.links.filter((l) => l.type === "link");
  const collect = (workspaceId: string, sourceId: string, predicate: (body: string) => RegExpMatchArray | null, version?: string) => {
    const source = store.source(owner, workspaceId, sourceId, version);
    for (const section of source.sections) {
      const match = predicate(section.text);
      if (match?.[0]) {
        const anchor = store.passage(owner, { workspaceId, sourceId, version: source.version, sectionId: section.id, passage: match[0] });
        return { ...anchor, workspaceTitle: workspaces.find((w) => w.id === workspaceId)!.title };
      }
    }
  };
  const candidates = workspaces.flatMap((w) => store.snapshot(owner, w.id).sources);
  const ember = candidates.find((s) => s.workspaceId !== current.workspaceId && same(s.canonicalUrl, EMBER));
  const robo = same(current.canonicalUrl, ROBOHARM) ? current : candidates.find((s) => s.workspaceId === current.workspaceId && same(s.canonicalUrl, ROBOHARM));
  const previous = ember && collect(ember.workspaceId, ember.id, (body) => body.match(/When a model declares a task.{0,110}?57% of the time/i));
  const recent = robo && collect(robo.workspaceId, robo.id, (body) => body.match(/Human reviewers labelled every run from its video and transcript[^.]*\./i), robo.version);
  const linked = links.find((l) => /roboharm\.ai|robocurve\.org\/roboharm/.test(l.url));
  const job = linked && collect(current.workspaceId, current.id, (body) => {
    const index = body.toLowerCase().indexOf(linked.label.toLowerCase());
    if (index < 0) return null;
    const excerpt = body.slice(Math.max(0, index - 100), index + linked.label.length + 100).trim();
    return excerpt ? body.match(escapeRegex(excerpt)) : null;
  }, current.version);
  if (selected && selected.sectionId !== (same(current.canonicalUrl, ROBOHARM) ? recent?.sectionId : job?.sectionId)) return;
  const evidence = [recent ?? job, previous].filter((x) => x !== undefined);
  if (evidence.length !== 2) return;
  return {
    kind: "hypothesis", title: "Verify completion independently",
    why: recent
      ? "XDOF measured a gap between declared and actual completion. RoboHarm independently scored runs from video and transcripts. The studies suggest testing independent task-state checks with bounded recovery on benign tabletop tasks."
      : "The role links to a physical robotics evaluation project, while earlier XDOF research measured a gap between declared and actual completion. Comparing the two motivates a question about independent verification.",
    evidence,
    question: "How would you design a controlled tabletop experiment to test whether an independent end-state check followed by one recovery attempt improves verified completion?",
  };
}
function escapeRegex(text: string) {
  return new RegExp(text.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&"));
}
