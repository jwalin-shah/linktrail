import assert from "node:assert/strict";
import test from "node:test";
import { extractHtml, RetrievalError, retrieveSource } from "../server/retrieval.js";

test("extracts structured sections and exact local context for original links", () => {
  const source = extractHtml(`
    <title>Fallback title</title>
    <meta property="og:title" content="Research page">
    <meta name="author" content="Source author">
    <link rel="canonical" href="/study/">
    <nav><a href="/unrelated">Navigation</a></nav>
    <main>
      <h1>Research page</h1>
      <p><a href="#discussion">Jump to discussion</a></p>
      <h2 id="methods">Methods</h2>
      <p>See the <strong><a href="../report/?first=1&amp;second=2">first report</a></strong> for details.</p>
      <p>Another reference to the <a href="../report/?first=1&amp;second=2">first report</a> came from a different sentence.</p>
      <ul><li>First item</li><li>Second item</li></ul>
      <table><tbody><tr><td>First cell</td><td colspan="2">Second cell</td></tr></tbody></table>
      <aside><h3>Sidebar note</h3><p>A note in the Methods section.</p></aside>
      <p>Part of the original Methods section, after the sidebar.</p>
      <h2 id="discussion">Discussion</h2>
      <p><a href="https://arxiv.org/abs/2604.01363">A preprint</a> is cited here.</p>
    </main>`, new URL("https://example.com/study/"));
  assert.equal(source.title, "Research page");
  assert.equal(source.author, "Source author");
  assert.equal(source.canonicalUrl, "https://example.com/study/");
  assert.deepEqual(source.sections.map(({ heading }) => heading), ["Research page", "Methods", "Discussion"]);
  assert.match(source.sections[0].html, /href="#discussion"/);
  assert.match(source.sections[1].text, /First item Second item First cell Second cell/);
  assert.match(source.sections[1].html, /<td colspan="2">Second cell<\/td>/);
  assert.match(source.sections[1].text, /after the sidebar/);
  assert.deepEqual(source.links.map(({ url, sectionId, context, type, provenance }) =>
    ({ url, sectionId, context, type, provenance })), [
    { url: "https://example.com/report/?first=1&second=2", sectionId: source.sections[1].id,
      context: "See the first report for details.", type: "link", provenance: "hyperlink" },
    { url: "https://example.com/report/?first=1&second=2", sectionId: source.sections[1].id,
      context: "Another reference to the first report came from a different sentence.", type: "link", provenance: "hyperlink" },
    { url: "https://arxiv.org/abs/2604.01363", sectionId: source.sections[2].id,
      context: "A preprint is cited here.", type: "citation", provenance: "hyperlink" },
  ]);
  assert.match(source.sections[1].html, /href="https:\/\/example.com\/report\/\?first=1&amp;second=2" data-link-id="l-1"/);
});

test("renders passive markup and original figure links for untrusted HTML", () => {
  const source = extractHtml(`
    <link rel="canonical" href="https://other.example.com/canonical">
    <base href="https://other.example.com/">
    <main><h1>Study</h1>
      <p style="color:red" onclick="test()">A <em>safe</em> paragraph containing &lt;escaped text&gt;.</p>
      <script>DO_NOT_RENDER_SCRIPT</script>
      <template><p>DO_NOT_RENDER_TEMPLATE</p></template>
      <iframe src="/embedded">DO_NOT_RENDER_FRAME</iframe>
      <form action="/submit">DO_NOT_RENDER_FORM</form>
      <p hidden>DO_NOT_RENDER_HIDDEN</p>
      <a href="javascript:void(0)">Unsupported link label</a>
      <figure><img src="/chart.png" alt="Original figure"><figcaption>Figure description</figcaption></figure>
    </main>`, new URL("https://example.com/"));
  const html = source.sections.map(({ html }) => html).join("");
  assert.equal(source.canonicalUrl, "https://example.com/");
  assert.doesNotMatch(html, /<img|DO_NOT_RENDER|<script|iframe|onclick|style=|javascript:|other.example.com/);
  assert.match(html, /<em>safe<\/em>/);
  assert.match(html, /&lt;escaped text&gt;/);
  assert.match(html, /Unsupported link label/);
  assert.match(html, /<figcaption>Figure description<\/figcaption>/);
  assert.deepEqual(source.links.map(({ url, provenance }) => ({ url, provenance })),
    [{ url: "https://example.com/chart.png", provenance: "media" }]);
});

test("rejects missing, malformed, unsupported and nonpublic destinations", async () => {
  const samples = [
    ["", "invalid_url"],
    ["http://", "invalid_url"],
    ["https://exa mple.com", "invalid_url"],
    ["ftp://example.com/file", "unsafe_url"],
    ["http://localhost/path", "unsafe_url"],
    ["http://127.0.0.1/", "unsafe_url"],
    ["http://[::1]/", "unsafe_url"],
    ["https://192.168.1.10/", "unsafe_url"],
    ["https://example.com:3000/", "unsafe_url"],
    ["https://some-user@example.com/", "unsafe_url"],
  ] as const;
  for (const [url, code] of samples) {
    await assert.rejects(retrieveSource(url),
      (error) => error instanceof RetrievalError && error.code === code);
  }
});

const live = process.env.LINKTRAIL_LIVE_SOURCES === "1";
test("uses the publisher paper title when the ACT PDF has no title metadata", { skip: !live, timeout: 20_000 }, async () => {
  const source = await retrieveSource("https://arxiv.org/pdf/2304.13705");
  assert.equal(source.status, "retrieved");
  assert.equal(source.type, "pdf");
  assert.match(source.title, /Learning Fine-Grained Bimanual Manipulation with Low-Cost Hardware/);
  assert.equal(source.sections.length, 18);
  assert.ok(source.assets?.some(({ id }) => id === "paper"));
});

test("indexes the original Diffusion Policy and OpenVLA PDFs above the former 6 MB cap", { skip: !live, timeout: 20_000 }, async () => {
  const variants = [
    ["https://arxiv.org/pdf/2303.04137v5", /Diffusion Policy/],
    ["https://arxiv.org/pdf/2406.09246v3", /OpenVLA/],
  ] as const;
  for (const [original, title] of variants) {
    const source = await retrieveSource(original);
    assert.equal(source.status, "retrieved");
    assert.equal(source.type, "pdf");
    assert.equal(source.originalUrl, original);
    assert.match(source.title, title);
    assert.ok(source.sections.length > 5);
    const asset = source.assets?.find(({ id }) => id === "paper");
    assert.ok(asset);
    assert.ok(Buffer.byteLength(asset.base64, "base64") > 6_000_000);
  }
});

test("retrieves live job posting and follows verified source links", { skip: !live, timeout: 40_000 }, async () => {
  const job = await retrieveSource("https://robocurve.org/careers/mts-frontier-robotics-evals/");
  assert.equal(job.status, "retrieved");
  assert.match(job.title, /Frontier Robotics Evals/);
  const dayToDay = job.sections.find(({ heading }) => heading === "Day to day");
  assert.ok(dayToDay);
  const harmLink = job.links.find(({ label }) => label === "safety and alignment");
  assert.ok(harmLink);
  assert.equal(harmLink.url, "https://roboharm.ai/");
  assert.equal(harmLink.sectionId, dayToDay.id);
  assert.match(harmLink.context, /Measuring the safety and alignment/);
  const [harm, xdof, github, paper] = await Promise.all([
    retrieveSource(harmLink.url),
    retrieveSource("https://www.xdof.ai/blog/evaluating-llms"),
    retrieveSource("https://inspectrobots.org/"),
    retrieveSource("https://arxiv.org/abs/2610.25287"),
  ]);
  assert.equal(harm.canonicalUrl, "https://robocurve.org/roboharm/");
  assert.match(harm.sections.find(({ anchor }) => anchor === "scoring")?.text || "", /Human reviewers labelled every run/);
  assert.match(xdof.sections.find(({ heading }) => heading === "Results")?.text || "", /complete only 57% of the time/);
  assert.equal(github.type, "github");
  assert.equal(github.canonicalUrl, "https://github.com/robocurve/inspect-robots");
  assert.equal(paper.type, "paper");
  assert.match(paper.title, /The Bitter Lesson Comes to Robotics/);
});

test("indexes source text from the larger Robocurve benchmark report", { skip: !live, timeout: 20_000 }, async () => {
  const source = await retrieveSource("https://robocurve.org/gpt-6-sol-robodojo-rc-tier-1/");
  assert.equal(source.status, "retrieved");
  assert.match(source.title, /GPT-6 Sol.*RoboDojo/i);
  assert.ok(source.sections.some(({ text }) => /grading|graded/i.test(text)));
});

test("offers a source-owned fallback for a missing page", { skip: !live, timeout: 20_000 }, async () => {
  const url = "https://robocurve.org/linktrail-missing-source-fixture/";
  const source = await retrieveSource(url);
  assert.equal(source.status, "external");
  assert.equal(source.originalUrl, url);
  assert.equal(source.sections.length, 0);
  assert.match(source.message || "", /HTTP 404/);
});
