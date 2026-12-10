import { EMBER } from "./connections.js";
import { Store } from "./store.js";
import { databasePath, demoOwner } from "./runtime.js";

const store = new Store(databasePath());
const owner = process.env.LINKTRAIL_SEED_OWNER ?? demoOwner;
const datasets = [
  { title: "XDOF", objective: "Understand how prior work measures task completion and failure recovery in vision-language-action models.", urls: [EMBER, "https://benchmarks.xdof.ai/"] },
  { title: "Robocurve", objective: "Prepare for the frontier robotics evaluation role by studying evaluation methodology and independent task-state verification.", urls: [] },
];
for (const { title, objective, urls } of datasets) {
  let workspaceId = store.list(owner).find((w) => w.title === title)?.id;
  if (!workspaceId) workspaceId = (await store.commit(owner, store.preview(owner, { operation: "create_workspace", payload: { title, objective } }).token)).workspaceId;
  for (const url of urls) {
    const workspace = store.snapshot(owner, workspaceId);
    if (workspace.sources.some((source) => source.canonicalUrl.replace(/\/$/, "") === url.replace(/\/$/, ""))) continue;
    await store.commit(owner, store.preview(owner, { operation: "import_source", workspaceId, payload: { url } }).token);
  }
  console.log(`${title}: ${workspaceId} (${store.snapshot(owner, workspaceId).sources.length} sources)`);
}
