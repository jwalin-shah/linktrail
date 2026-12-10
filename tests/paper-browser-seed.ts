import sharp from "sharp";
import { encodeFigure } from "../server/paper-assets.js";
import { extractHtml, preparePdf, type RetrievedSource } from "../server/retrieval.js";
import { demoOwner } from "../server/runtime.js";
import { Store } from "../server/store.js";
import { samplePdf } from "./paper-fixture.js";

const pdfUrl = "https://publisher.example.com/study.pdf";
const htmlUrl = "https://publisher.example.com/figures";
const pdf = await preparePdf(samplePdf(), pdfUrl, new URL(pdfUrl), new AbortController().signal);
if (pdf.status !== "retrieved") throw new Error("Could not prepare the paper fixture");
const html = extractHtml(`<main><h1>Figure Study</h1><p>A study with enough ordinary text for the reader.</p>
  <figure><img src="/chart.png" alt="Blue plot"><figcaption>Source caption about a blue plot.</figcaption></figure></main>`, new URL(htmlUrl));
const png = await sharp({ create: { width: 40, height: 30, channels: 3, background: "blue" } }).png().toBuffer();
const figure = await encodeFigure(png, "image/png");
if (!figure || !html.figures?.length) throw new Error("Could not prepare the figure fixture");
const page: RetrievedSource = { ...html, originalUrl: htmlUrl, type: "web", status: "retrieved",
  retrievedAt: new Date().toISOString(), version: "figure-fixture-v1",
  assets: [{ id: "figure-1", mime: "image/webp", base64: figure.toString("base64") }] };
const store = new Store(process.env.LINKTRAIL_DB!, async (url) => url === pdfUrl ? pdf : page);
const workspaceId = (await store.commit(demoOwner, store.preview(demoOwner, {
  operation: "create_workspace", payload: { title: "Paper verification" },
}).token)).workspaceId;
for (const url of [pdfUrl, htmlUrl]) {
  await store.commit(demoOwner, store.preview(demoOwner, { workspaceId, operation: "import_source", payload: { url } }).token);
}
console.log(`Paper fixture ready: ${workspaceId}`);
