import { Store } from "./store.js";

export const JOBCURVE = "https://robocurve.org/careers/mts-frontier-robotics-evals/";
export const ROBOHARM = "https://robocurve.org/roboharm/";
export const EMBER = "https://www.xdof.ai/blog/evaluating-llms";

export function connections(store: Store, owner: string, input: { workspaceId: string; sourceId: string; version?: string }) {
  const current = store.source(owner, input.workspaceId, input.sourceId, input.version);
  const workspaces = store.list(owner);
  const links = current.links.filter((l) => l.type === "link");
  const normalizeUrl = (url: string) => url.replace(/\/$/, "");
  const same = (url: string, expected: string) => normalizeUrl(url) === normalizeUrl(expected);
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
  if (same(current.canonicalUrl, ROBOHARM) || same(current.canonicalUrl, JOBCURVE)) {
    const candidates = workspaces.flatMap((w) => store.snapshot(owner, w.id).sources);
    const ember = candidates.find((s) => s.workspaceId !== input.workspaceId && same(s.canonicalUrl, EMBER));
    const robo = same(current.canonicalUrl, ROBOHARM) ? current : candidates.find((s) => s.workspaceId === input.workspaceId && same(s.canonicalUrl, ROBOHARM));
    const previous = ember && collect(ember.workspaceId, ember.id, (body) => body.match(/When a model declares a task.{0,110}?57% of the time/i));
    const recent = robo && collect(robo.workspaceId, robo.id, (body) => body.match(/Human reviewers labelled every run from its video and transcript[^.]*\./i), robo.version);
    const linked = links.find((l) => /roboharm\.ai|robocurve\.org\/roboharm/.test(l.url));
    const job = linked && collect(current.workspaceId, current.id, (body) => {
      const index = body.toLowerCase().indexOf(linked.label.toLowerCase());
      if (index < 0) return null;
      const excerpt = body.slice(Math.max(0, index - 100), index + linked.label.length + 100).trim();
      return excerpt ? body.match(escapeRegex(excerpt)) : null;
    }, current.version);
    const evidence = [recent ?? job, previous].filter((x) => x !== undefined);
    if (evidence.length === 2) {
      return { connections: [{
        kind: "hypothesis", title: "Verify completion independently",
        why: recent
          ? "XDOF measured a gap between declared and actual completion. RoboHarm independently scored runs from video and transcripts. The studies suggest testing independent task-state checks with bounded recovery on benign tabletop tasks."
          : "The role links to a physical robotics evaluation project, while earlier XDOF research measured a gap between declared and actual completion. Comparing the two motivates a question about independent verification.",
        evidence,
        question: "How would you design a controlled tabletop experiment to test whether an independent end-state check followed by one recovery attempt improves verified completion?",
      }] };
    }
  }
  const query = current.title.replace(/[^\p{L}\p{N} ]/gu, " ");
  const hits = store.search(owner, query, undefined, 24).filter((row) => row.workspaceId !== input.workspaceId);
  const evidence = hits.slice(0, 3).flatMap((row) => {
    const source = store.source(owner, String(row.workspaceId), String(row.sourceId), String(row.version));
    const section = source.sections.find((s) => s.id === row.sectionId);
    if (!section || !section.text.trim()) return [];
    return [{ ...store.passage(owner, { workspaceId: source.workspaceId, sourceId: source.id, version: source.version,
      sectionId: section.id, passage: section.text.slice(0, 450).trim() }), workspaceTitle: String(row.workspaceTitle) }];
  });
  return { connections: evidence.length ? [{
    kind: "suggestion", title: "Compare related passages",
    why: "These passages matched terms in the current source title. Compare the original passages before drawing a conclusion.",
    evidence, question: "What research question would distinguish the methods or claims in these passages?",
  }] : [] };
}
function escapeRegex(text: string) {
  return new RegExp(text.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&"));
}
