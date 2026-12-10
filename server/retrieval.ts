import { createHash } from "node:crypto";
import { lookup } from "node:dns/promises";
import type { LookupFunction } from "node:net";
import { request as requestHttp, type IncomingMessage } from "node:http";
import { request as requestHttps } from "node:https";
import { load, type CheerioAPI } from "cheerio";
import type { AnyNode, Element } from "domhandler";
import ipaddr from "ipaddr.js";
import { encodeFigure, FIGURE_INPUT_BYTES, indexPdf, PDF_BYTES, type ReaderAsset } from "./paper-assets.js";

export type SourceType = "web" | "paper" | "pdf" | "github" | "media";
export type SourceSection = {
  id: string; heading: string; anchor: string; text: string; html: string;
  page?: { number: number; width: number; height: number };
};
export type SourceFigure = { id: string; sectionId: string; url: string; caption?: string; alt?: string };
export type SourceLink = {
  id: string;
  url: string;
  label: string;
  sectionId: string;
  context: string;
  type: "link" | "citation";
  provenance: "hyperlink" | "media";
};
export type RetrievedSource = {
  originalUrl: string;
  canonicalUrl: string;
  type: SourceType;
  title: string;
  author?: string;
  status: "retrieved" | "external";
  retrievedAt: string;
  version: string;
  sections: SourceSection[];
  links: SourceLink[];
  figures?: SourceFigure[];
  assets?: ReaderAsset[];
  message?: string;
};

export class RetrievalError extends Error {
  constructor(
    readonly code: "invalid_url" | "unsafe_url" | "timeout" | "unavailable" | "too_large" | "busy",
    message: string,
  ) {
    super(message);
    this.name = "RetrievalError";
  }
}

const MAX_HTML_BYTES = 5_000_000;
const MAX_RENDERED = 320_000;
const MAX_SECTIONS = 120;
const MAX_LINKS = 450;
const MAX_REDIRECTS = 4;
const TIMEOUT_MS = 15_000;
const MAX_CONCURRENT = 6;
let active = 0;

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function publicIp(address: string) {
  if (!ipaddr.isValid(address)) return false;
  const ip = ipaddr.process(address);
  if (ip.range() !== "unicast") return false;
  return ip.kind() === "ipv4" || (ip.toByteArray()[0] & 0xe0) === 0x20;
}

function checkUrl(raw: string) {
  const input = raw.trim();
  if (!input || input.length > 2048 || /[\u0000-\u0020\u007f]/u.test(input)) {
    throw new RetrievalError("invalid_url", "Enter a valid public HTTP or HTTPS URL.");
  }
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new RetrievalError("invalid_url", "Enter a valid public HTTP or HTTPS URL.");
  }
  const hostname = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  const address = ipaddr.isValid(hostname);
  const blockedHost = !address && (!hostname.includes(".") ||
    /(?:^|\.)(?:localhost|local|internal|home|lan|onion|test|invalid|example|alt|arpa)$/i.test(hostname));
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.port ||
      !hostname || blockedHost || (address && !publicIp(hostname))) {
    throw new RetrievalError("unsafe_url", "This destination is outside the public web or uses an unsupported URL.");
  }
  return url;
}

function bounded<T>(promise: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const abort = () => reject(signal.reason);
    signal.addEventListener("abort", abort, { once: true });
    promise.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}

async function openPublic(url: URL, signal: AbortSignal, accept = "text/html, application/xhtml+xml, text/plain, application/pdf;q=0.8, */*;q=0.2"): Promise<IncomingMessage> {
  const hostname = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = await bounded(lookup(hostname, { all: true }), signal);
  if (!addresses.length || addresses.some(({ address }) => !publicIp(address))) {
    throw new RetrievalError("unsafe_url", "This destination resolves outside the public web.");
  }
  // Keep the original URL for Host, SNI, and certificate checks. The custom lookup
  // uses the addresses validated above, avoiding a second DNS resolution at connect time.
  const pinnedLookup: LookupFunction = (_host, options, callback) => {
    if (options.all) {
      callback(null, addresses);
      return;
    }
    const selected = addresses.find(({ family }) => !options.family || family === options.family);
    if (!selected) {
      callback(Object.assign(new Error("Address family unavailable"), { code: "ENOTFOUND" }), "", 0);
      return;
    }
    callback(null, selected.address, selected.family);
  };
  const request = url.protocol === "https:" ? requestHttps : requestHttp;
  return new Promise((resolve, reject) => {
    const req = request(url, {
      agent: false,
      lookup: pinnedLookup,
      signal,
      headers: {
        Accept: accept,
        "Accept-Encoding": "identity",
        "User-Agent": "LinkTrail/0.1 (user-initiated research reader)",
      },
    }, resolve);
    req.on("error", reject);
    req.end();
  });
}

function clean(text: string) {
  return text.replace(/\s+/gu, " ").trim();
}

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function linkUrl(input: string | undefined, base: URL) {
  if (!input?.trim()) return undefined;
  try {
    return checkUrl(new URL(input, base).href);
  } catch {
    return undefined;
  }
}

const headings = /^h[1-6]$/;
const suppress = new Set([
  "script", "style", "template", "iframe", "object", "embed", "svg", "math",
  "form", "input", "button", "select", "textarea", "noscript", "nav", "footer",
]);
const block = new Set([
  "p", "ul", "ol", "dl", "blockquote", "pre", "table", "figure", "details", "hr",
]);
const markup = new Set([
  ...block, "li", "dt", "dd", "thead", "tbody", "tfoot", "tr", "th", "td", "caption",
  "figcaption", "summary", "b", "strong", "i", "em", "u", "s", "del", "ins", "sub",
  "sup", "code", "kbd", "samp", "mark", "small", "br", "cite", "abbr", "time",
  "div", "span", "section", "aside", "h1", "h2", "h3", "h4", "h5", "h6",
]);
const textBoundaries = new Set([...block, "li", "dt", "dd", "tr", "th", "td", "figcaption", "br"]);

function visibleText(node: AnyNode): string {
  if (node.type === "text") return node.data;
  if (node.type !== "tag" || suppress.has(node.name)) return "";
  const body = node.children.map(visibleText).join("");
  return textBoundaries.has(node.name) ? ` ${body} ` : body;
}

function elements($: CheerioAPI) {
  for (const selector of ["#readme article", "main article", "article", "main", '[role="main"]', "body"]) {
    const candidates = $(selector).toArray().sort((a, b) => $(b).text().length - $(a).text().length);
    if (candidates[0] && clean($(candidates[0]).text()).length >= 40) return $(candidates[0]);
  }
  return $("body");
}

function sourceType(url: URL, contentType: string): SourceType {
  if (contentType === "application/pdf" || /\.pdf$/i.test(url.pathname)
      || (url.hostname === "arxiv.org" && url.pathname.startsWith("/pdf/"))) return "pdf";
  if (/^(audio|video|image)\//.test(contentType) || /\.(mp3|mp4|mov|webm|wav|zip|csv|parquet)$/i.test(url.pathname)) {
    return "media";
  }
  if (url.hostname === "github.com") return "github";
  if (url.hostname === "arxiv.org" || url.hostname === "doi.org") return "paper";
  return "web";
}

function createSection(heading: string, position: number, sourceAnchor?: string) {
  const slug = heading.toLowerCase().normalize("NFKD").replace(/\p{Diacritic}/gu, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 64);
  const id = `s-${position + 1}-${slug || "section"}`;
  const anchor = sourceAnchor && /^[\w:.-]{1,100}$/.test(sourceAnchor) ? sourceAnchor : id;
  return { id, heading, anchor, text: "", html: "" };
}

function exactContext(context: string, label: string) {
  const normalized = clean(context);
  const offset = Math.max(0, normalized.indexOf(label) - 180);
  return normalized.slice(offset, offset + 480) || label;
}

export function extractHtml(html: string, base: URL) {
  const $ = load(html);
  const title = clean($('meta[property="og:title"]').first().attr("content") ||
    $('meta[name="citation_title"]').first().attr("content") || $("h1").first().text() ||
    $("title").first().text() || base.hostname).slice(0, 300);
  const author = clean([
    ...$('meta[name="citation_author"]').toArray().map((node) => $(node).attr("content")),
  ].filter(Boolean).join(", ") || $('meta[name="author"]').first().attr("content") ||
     $('meta[property="og:site_name"]').first().attr("content") || "").slice(0, 400) || undefined;
  const root = elements($);
  root.find([...suppress, "[hidden]", '[aria-hidden="true"]'].join(",")).remove();
  const links: SourceLink[] = [];
  const figures: SourceFigure[] = [];
  const sections: SourceSection[] = [createSection("Overview", 0)];
  const canonical = linkUrl($('link[rel="canonical"]').first().attr("href"), base);
  const canonicalUrl = canonical?.origin === base.origin ? canonical.href : base.href;
  const anchorBases = new Set([canonicalUrl, base.href].map((href) => href.split("#")[0]));
  const headingAnchors = new Set(root.find("h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]")
    .toArray().map((node) => $(node).attr("id")).filter((id) => id && /^[\w:.-]{1,100}$/.test(id)));
  let current = sections[0];
  let rendered = 0;

  function addLink(node: Element, target: URL, label: string, body: string): string {
    if (anchorBases.has(target.href.split("#")[0]) && target.hash) {
      if (headingAnchors.has(target.hash.slice(1))) {
        return `<a href="${escapeHtml(target.hash)}">${body}</a>`;
      }
      return `<a href="${escapeHtml(target.href)}" rel="noopener noreferrer">${body}</a>`;
    }
    if (links.length >= MAX_LINKS) {
      return `<a href="${escapeHtml(target.href)}" rel="noopener noreferrer">${body}</a>`;
    }
    const container = $(node).closest("p, li, td, th, figcaption, blockquote, h1, h2, h3, h4, h5, h6");
    const context = exactContext(container.length ? visibleText(container[0]) : $(node).parent().text(), label);
    const rel = $(node).attr("rel") || "";
    const provenance = node.name === "a" ? "hyperlink" : "media";
    const citation = /(?:^|\s)(?:cite|citation)(?:$|\s)/i.test(rel)
      || $(node).attr("role") === "doc-biblioref" || $(node).hasClass("citation")
      || target.hostname === "doi.org" || (target.hostname === "arxiv.org" && target.pathname.startsWith("/abs/"));
    const id = `l-${links.length + 1}`;
    links.push({ id, url: target.href, label, sectionId: current.id, context, type: citation ? "citation" : "link", provenance });
    return `<a href="${escapeHtml(target.href)}" data-link-id="${id}" rel="noopener noreferrer">${body}</a>`;
  }

  function render(node: AnyNode): string {
    if (node.type === "text") return escapeHtml(node.data);
    if (node.type !== "tag") return "";
    const name = node.name.toLowerCase();
    if (suppress.has(name)) return "";
    const children = () => node.children.map(render).join("");
    if (name === "a") {
      const body = children();
      const url = linkUrl($(node).attr("href"), base);
      const label = clean($(node).text() || $(node).attr("aria-label") || url?.hostname || "").slice(0, 240);
      return url && label ? addLink(node, url, label, body.trim() || escapeHtml(label)) : body;
    }
    if (name === "img" && $(node).closest("figure").length && figures.length < 6) {
      const figure = $(node).closest("figure");
      const url = linkUrl($(node).attr("src"), base);
      const caption = clean(figure.find("figcaption").first().text()).slice(0, 1000) || undefined;
      const alt = clean($(node).attr("alt") || "").slice(0, 200) || undefined;
      if (url && url.origin === base.origin && (caption || alt)) {
        const id = `figure-${figures.length + 1}`;
        figures.push({ id, sectionId: current.id, url: url.href, caption, alt });
        if ($(node).parents("a").length) return `<span data-figure-id="${id}">${escapeHtml(alt || "Original image")}</span>`;
        const fallback = addLink(node, url, alt || "Open original figure", escapeHtml(alt || "Open original figure"));
        return `<span data-figure-id="${id}">${fallback}</span>`;
      }
    }
    if (name === "img" && $(node).parents("a").length) {
      return escapeHtml(clean($(node).attr("alt") || "").slice(0, 200));
    }
    if (name === "img" || name === "video" || name === "audio") {
      const url = linkUrl($(node).attr("src") || $(node).find("source").first().attr("src"), base);
      const label = clean($(node).attr("alt") || $(node).attr("aria-label") ||
        (name === "img" ? "Open original figure" : `Open original ${name}`)).slice(0, 200);
      return url ? addLink(node, url, label, escapeHtml(label)) : escapeHtml(label);
    }
    if (name === "br" || name === "hr") return `<${name}>`;
    const firstFigure = figures.length;
    const body = children();
    if (!markup.has(name) || !body.trim()) return body;
    // Preserve table spans using capped integers only. Every other attribute is authored here.
    const spanAttrs = ["td", "th"].includes(name)
      ? ["colspan", "rowspan"].flatMap((key) => {
        const value = Number($(node).attr(key));
        return Number.isInteger(value) && value > 1 && value <= 40 ? [` ${key}="${value}"`] : [];
      }).join("")
      : "";
    const figureControls = name === "figure"
      ? figures.slice(firstFigure).map(({ id }) => `<span data-figure-controls="${id}"></span>`).join("")
      : "";
    return `<${name}${spanAttrs}>${body}${figureControls}</${name}>`;
  }

  function append(node: AnyNode) {
    const firstLink = links.length;
    const firstFigure = figures.length;
    const fragment = render(node);
    if (!fragment.trim()) return;
    if (rendered + fragment.length > MAX_RENDERED) {
      links.length = firstLink;
      figures.length = firstFigure;
      return;
    }
    current.html += fragment;
    rendered += fragment.length;
    current.text += " " + visibleText(node);
  }

  function walk(node: AnyNode) {
    if (sections.length > MAX_SECTIONS || rendered >= MAX_RENDERED) return;
    if (node.type === "text") {
      if (node.data.trim()) append(node);
      return;
    }
    if (node.type !== "tag" || suppress.has(node.name)) return;
    const name = node.name.toLowerCase();
    if (headings.test(name)) {
      const heading = clean($(node).text()).slice(0, 240);
      if (heading) {
        current = createSection(heading, sections.length, $(node).attr("id"));
        sections.push(current);
        if ($(node).find("a[href]").length) {
          for (const child of node.children) append(child);
        }
      }
      return;
    }
    // Keep inset callouts together, including their headings, without breaking the enclosing section.
    const callout = name === "aside" || (name === "div" &&
      $(node).children().first().is("hr") && $(node).children().last().is("hr"));
    if (callout) {
      append(node);
      return;
    }
    // Walk through layout containers and keep semantic blocks and their inline markup together.
    if (["div", "main", "section", "article", "header", "body"].includes(name) ||
        (block.has(name) && name !== "table" && $(node).find("h1,h2,h3,h4,h5,h6").length)) {
      for (const child of node.children) walk(child);
      return;
    }
    append(node);
  }

  for (const node of root.contents().toArray()) walk(node);
  const result = sections.map((section) => ({ ...section, text: clean(section.text) }))
    .filter((section, index) => index > 0 || section.text || section.html);
  return { title, author, canonicalUrl, sections: result, links, ...(figures.length ? { figures } : {}) };
}

function external(originalUrl: string, resolvedUrl: URL, type: SourceType, message: string): RetrievedSource {
  const canonicalUrl = resolvedUrl.href;
  const title = resolvedUrl.pathname.split("/").filter(Boolean).at(-1) || resolvedUrl.hostname;
  return {
    originalUrl, canonicalUrl, type, title, status: "external", message, retrievedAt: new Date().toISOString(),
    version: digest(JSON.stringify({ canonicalUrl, type, status: "external" })), sections: [], links: [],
  };
}

async function readBytes(res: IncomingMessage, maxBytes: number) {
  if (Number(res.headers["content-length"]) > maxBytes) {
    res.destroy();
    throw new RetrievalError("too_large", "This source exceeds the in-reader size limit. Open the original instead.");
  }
  let bytes = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of res) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    bytes += buffer.byteLength;
    if (bytes > maxBytes) {
      throw new RetrievalError("too_large", "This source exceeds the in-reader size limit. Open the original instead.");
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

async function readBody(res: IncomingMessage) {
  const body = await readBytes(res, MAX_HTML_BYTES);
  const charset = res.headers["content-type"]?.match(/charset=["']?([\w-]+)/i)?.[1] || "utf-8";
  try {
    return new TextDecoder(charset).decode(body);
  } catch {
    return body.toString("utf8");
  }
}

const pdfTooLarge = `This PDF exceeds the ${PDF_BYTES / 1_000_000} MB reader limit. Open the original to read it.`;

async function retrievePdf(res: IncomingMessage, originalUrl: string, url: URL, parentSignal: AbortSignal): Promise<RetrievedSource> {
  try {
    const pdf = await preparePdf(await readBytes(res, PDF_BYTES), originalUrl, url, parentSignal);
    const id = arxivPdfId(url);
    if (pdf.status !== "retrieved" || !id || pdf.title !== id) return pdf;
    const title = await arxivTitle(id, parentSignal);
    return title ? { ...pdf, title } : pdf;
  } catch (error) {
    return external(originalUrl, url, "pdf", error instanceof RetrievalError && error.code === "too_large"
      ? pdfTooLarge
      : "This PDF could not be retrieved. Open the original to check access.");
  }
}

export async function preparePdf(body: Buffer, originalUrl: string, url: URL, parentSignal: AbortSignal): Promise<RetrievedSource> {
  const fallback = (message: string) => external(originalUrl, url, "pdf", message);
  const signal = AbortSignal.any([parentSignal, AbortSignal.timeout(8_000)]);
  try {
    if (body.length > PDF_BYTES) return fallback(pdfTooLarge);
    if (body.toString("ascii", 0, 5) !== "%PDF-") {
      return fallback("The original did not return a readable PDF. Open the original to check access.");
    }
    const { pages, title, author } = await indexPdf(body, signal);
    const sections = pages.map(({ width, height, text }, index) => {
      const number = index + 1;
      const { id, heading } = createSection(`Page ${number}`, index);
      return { id, heading, anchor: `page=${number}`, text, html: "", page: { number, width, height } };
    });
    return {
      title: title || url.pathname.split("/").filter(Boolean).at(-1) || url.hostname,
      author, originalUrl, canonicalUrl: url.href, type: "pdf", status: "retrieved",
      retrievedAt: new Date().toISOString(), version: createHash("sha256").update("pdf-v1\0").update(body).digest("hex"),
      sections, links: [], assets: [{ id: "paper", mime: "application/pdf", base64: body.toString("base64") }],
    };
  } catch {
    return fallback("This PDF could not be prepared for the reader. Open the original for the complete paper.");
  }
}

async function retrieveFigure(figure: SourceFigure, parentSignal: AbortSignal): Promise<ReaderAsset | undefined> {
  const signal = AbortSignal.any([parentSignal, AbortSignal.timeout(3_500)]);
  try {
    const res = await openPublic(checkUrl(figure.url), signal, "image/png, image/jpeg, image/webp, image/gif");
    const encoding = res.headers["content-encoding"]?.toLowerCase();
    const type = res.headers["content-type"]?.split(";")[0].trim().toLowerCase() || "";
    if (res.statusCode !== 200 || (encoding && encoding !== "identity") ||
      !["image/png", "image/jpeg", "image/webp", "image/gif"].includes(type)) {
      res.destroy();
      return undefined;
    }
    const raster = await encodeFigure(await readBytes(res, FIGURE_INPUT_BYTES), type);
    if (raster) return { id: figure.id, mime: "image/webp", base64: raster.toString("base64") };
  } catch {
    // Keep the source-owned link and caption if the raster could not be fetched safely.
  }
  return undefined;
}

async function htmlSource(body: string, url: URL, originalUrl: string, type: SourceType, signal: AbortSignal): Promise<RetrievedSource> {
  const content = extractHtml(body, url);
  if (!content.sections.some((section) => section.text || section.html)) {
    return external(originalUrl, url, type, "The source provides no readable content here. Open the original.");
  }
  const assets = (await Promise.all((content.figures ?? []).map((figure) => retrieveFigure(figure, signal))))
    .filter((asset): asset is ReaderAsset => Boolean(asset));
  return {
    ...content, originalUrl, type, status: "retrieved", retrievedAt: new Date().toISOString(),
    ...(assets.length ? { assets } : {}),
    version: digest(JSON.stringify({ ...content, type, ...(assets.length ? { assets } : {}) })),
  };
}

function arxivPdfId(url: URL) {
  if (url.origin === "https://arxiv.org") return url.pathname.match(/^\/pdf\/(\d{4}\.\d{4,5}(?:v[1-9]\d*)?)\/?$/)?.[1];
}

async function arxivTitle(id: string, parentSignal: AbortSignal) {
  const signal = AbortSignal.any([parentSignal, AbortSignal.timeout(2000)]);
  try {
    const res = await openPublic(new URL(`https://arxiv.org/abs/${id}`), signal, "text/html");
    if (res.statusCode !== 200 || !/^text\/html\b/i.test(res.headers["content-type"] ?? "") ||
        (res.headers["content-encoding"] && res.headers["content-encoding"] !== "identity")) {
      res.destroy();
      return;
    }
    const page = load(await readBody(res));
    return clean(page('meta[name="citation_title"]').attr("content") ?? "").slice(0, 300);
  } catch {
    return undefined;
  }
}

async function arxivHtmlFallback(pdf: RetrievedSource, resolved: URL, signal: AbortSignal): Promise<RetrievedSource> {
  const id = arxivPdfId(resolved);
  if (pdf.status !== "external" || !id || signal.aborted) return pdf;
  const url = new URL(`/html/${id}`, resolved);
  try {
    const html = await openPublic(url, signal, "text/html, application/xhtml+xml");
    if (html.statusCode !== 200 || !/^text\/html\b/i.test(html.headers["content-type"] ?? "") ||
        (html.headers["content-encoding"] && html.headers["content-encoding"] !== "identity")) {
      html.destroy();
      return pdf;
    }
    const body = await readBody(html);
    const page = load(body);
    if (!page("article.ltx_document").length) return pdf;
    const publication = await htmlSource(body, url, pdf.originalUrl, "paper", signal);
    if (publication.status !== "retrieved") return pdf;
    return { ...publication, message: "Showing the publisher’s HTML. Use Original to open the complete PDF." };
  } catch {
    return pdf;
  }
}

export async function retrieveSource(rawUrl: string): Promise<RetrievedSource> {
  const start = checkUrl(rawUrl);
  const originalUrl = start.href;
  let url = new URL(start.href);
  url.hash = "";
  if (active >= MAX_CONCURRENT) {
    throw new RetrievalError("busy", "The reader is busy. Try opening this source again in a moment.");
  }
  active++;
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    for (let redirect = 0; redirect <= MAX_REDIRECTS; redirect++) {
      const res = await openPublic(url, signal);
      const code = res.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(code)) {
        res.destroy();
        if (!res.headers.location) break;
        const next = linkUrl(res.headers.location, url);
        if (!next || (url.protocol === "https:" && next.protocol !== "https:")) {
          throw new RetrievalError("unsafe_url", "The source redirected to an unsupported destination.");
        }
        next.hash = "";
        url = next;
        continue;
      }
      if (code < 200 || code >= 300) {
        res.destroy();
        if ([401, 403, 404, 410, 429].includes(code)) {
          return external(originalUrl, url, sourceType(url, ""),
            `The original site returned HTTP ${code}. Open the source to check its availability.`);
        }
        throw new RetrievalError("unavailable", `The original site returned HTTP ${code}. Try the original source.`);
      }
      const contentType = res.headers["content-type"]?.split(";")[0].trim().toLowerCase() || "";
      const encoding = res.headers["content-encoding"]?.toLowerCase();
      const type = sourceType(url, contentType);
      if ((!encoding || encoding === "identity") && type === "pdf") {
        return await arxivHtmlFallback(await retrievePdf(res, originalUrl, url, signal), url, signal);
      }
      if ((encoding && encoding !== "identity") || type === "media" ||
        !["text/html", "application/xhtml+xml", "text/plain", ""].includes(contentType)) {
        res.destroy();
        return external(originalUrl, url, type, "Open the original to view this format.");
      }
      let body;
      try {
        body = await readBody(res);
      } catch (error) {
        if (error instanceof RetrievalError && error.code === "too_large") {
          return external(originalUrl, url, type, "This page is too large to index. Open the publisher’s page for the full report.");
        }
        throw error;
      }
      return await htmlSource(contentType === "text/plain" ? `<main><pre>${escapeHtml(body)}</pre></main>` : body, url, originalUrl, type, signal);
    }
    throw new RetrievalError("unavailable", "The source exceeds the redirect limit or has an incomplete redirect.");
  } catch (error) {
    if (error instanceof RetrievalError) throw error;
    if (signal.aborted) throw new RetrievalError("timeout", "The source took too long to respond. Try the original source.");
    throw new RetrievalError("unavailable", "Could not connect to this source. Open the original or retry.");
  } finally {
    active--;
  }
}
