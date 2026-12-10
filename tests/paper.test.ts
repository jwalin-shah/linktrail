import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { encodeFigure, PDF_BYTES } from "../server/paper-assets.js";
import { extractHtml, preparePdf } from "../server/retrieval.js";
import { samplePdf } from "./paper-fixture.js";

const url = new URL("https://publisher.example.com/study.pdf");
const prepare = (body: Buffer) => preparePdf(body, url.href, url, new AbortController().signal);

test("indexes original PDF pages and binds the stored bytes to their version", async () => {
  const body = samplePdf();
  const source = await prepare(body);
  assert.equal(source.status, "retrieved");
  assert.deepEqual(source.sections.map(({ page }) => page), [
    { number: 1, width: 612, height: 792 }, { number: 2, width: 612, height: 792 },
  ]);
  assert.match(source.sections[0].text, /Alpha study states paper selection works/);
  assert.match(source.sections[1].text, /Beta page preserves/);
  assert.deepEqual(Buffer.from(source.assets![0].base64, "base64"), body);
  assert.equal((await prepare(body)).version, source.version);
  assert.notEqual((await prepare(Buffer.concat([body, Buffer.from("\n")]))).version, source.version);
});

test("returns an original-link fallback for invalid and oversized PDFs", async () => {
  for (const body of [Buffer.from("%PDF-broken"), Buffer.alloc(PDF_BYTES + 1)]) {
    const source = await prepare(body);
    assert.equal(source.status, "external");
    assert.equal(source.originalUrl, url.href);
    assert.equal(source.assets, undefined);
    assert.ok(source.message);
  }
});

test("bounds figure raster processing and keeps safe source provenance", async () => {
  const png = await sharp({ create: { width: 30, height: 20, channels: 3, background: "blue" } }).png().toBuffer();
  const webp = await encodeFigure(png, "image/png");
  assert.ok(webp);
  assert.equal((await sharp(webp).metadata()).format, "webp");
  assert.equal(await encodeFigure(Buffer.from("<svg onload=alert(1)>"), "image/png"), undefined);
  assert.equal(await encodeFigure(png, "image/svg+xml"), undefined);
  const source = extractHtml(`<main><h1>Study</h1><figure><img src="/chart.png" alt="Plot">
    <figcaption>Comparison from the source.</figcaption></figure><p>Additional source text for extraction.</p></main>`,
  new URL("https://publisher.example.com/study"));
  assert.deepEqual(source.figures?.map(({ url, caption, alt }) => ({ url, caption, alt })), [{
    url: "https://publisher.example.com/chart.png", caption: "Comparison from the source.", alt: "Plot",
  }]);
  assert.match(source.sections[0].html, /data-figure-controls="figure-1"/);
});
