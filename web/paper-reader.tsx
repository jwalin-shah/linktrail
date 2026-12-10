import { useEffect, useRef, useState } from "react";
import { AnnotationMode, getDocument, GlobalWorkerOptions, PDFDataRangeTransport, TextLayer, type PDFDocumentProxy, type RenderTask } from "pdfjs-dist";
import workerScript from "pdfjs-dist/build/pdf.worker.min.mjs?raw";
import { ASSET_CHUNK, PDF_BUFFERED_BYTES } from "../shared/reader-limits.js";
import { openReaderAsset } from "./bridge.js";
import type { Section, Source } from "./types.js";
import "./paper-reader.css";

const PDF_MIME = "application/pdf";

export function pdfSelection(range: Range, selection: Selection, page: HTMLElement) {
  const run = (node: Node) => (node instanceof Element ? node : node.parentElement)
    ?.closest<HTMLElement>("[data-pdf-run]");
  const start = run(range.startContainer);
  const end = run(range.endContainer);
  if (!start || !end) return selection.toString().trim();
  const runs = [...page.querySelectorAll<HTMLElement>("[data-pdf-run]")];
  const from = runs.indexOf(start);
  const to = runs.indexOf(end);
  if (from < 0 || to < from) return "";
  return runs.slice(from, to + 1).map((element, i) => (element.textContent ?? "").slice(
    i === 0 ? range.startOffset : 0, i === to - from ? range.endOffset : undefined,
  )).join(" ").trim();
}

export function PaperReader({ source }: { source: Source }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>();
  const [failure, setFailure] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let task: ReturnType<typeof getDocument> | undefined;
    let workerUrl: string | undefined;
    let rendering = false;
    function fail(message: string) {
      if (controller.signal.aborted) return;
      controller.abort();
      window.clearTimeout(timer);
      if (task) void task.destroy().catch(() => undefined);
      setPdf(undefined);
      setFailure(message);
    }
    const timer = window.setTimeout(() => fail(rendering ? "The PDF renderer did not respond in time." : "PDF delivery timed out."), 25_000);
    async function load() {
      try {
        const asset = await openReaderAsset(source, "paper", PDF_MIME, controller.signal);
        let input;
        if (asset.totalBytes <= PDF_BUFFERED_BYTES) {
          input = { data: await asset.read(0, asset.totalBytes) };
        } else {
          const range = new PDFDataRangeTransport(asset.totalBytes, asset.initial.slice());
          range.requestDataRange = (begin, end) => {
            void asset.read(begin, end).then((bytes) => {
              if (!controller.signal.aborted) range.onDataRange(begin, bytes);
            }).catch(() => fail("A portion of the PDF could not be loaded."));
          };
          input = { range, rangeChunkSize: ASSET_CHUNK, disableStream: true, disableAutoFetch: true };
        }
        controller.signal.throwIfAborted();
        rendering = true;
        workerUrl = URL.createObjectURL(new Blob([workerScript], { type: "text/javascript" }));
        GlobalWorkerOptions.workerSrc = workerUrl;
        task = getDocument({
          ...input,
          enableXfa: false,
          maxImageSize: 6_000_000,
          canvasMaxAreaInBytes: 28_000_000,
          useWasm: false,
          useWorkerFetch: false,
          verbosity: 0,
        });
        const loaded = await task.promise;
        if (loaded.numPages !== source.sections.length) throw new Error("PDF version does not match the reader.");
        if (!controller.signal.aborted) setPdf(loaded);
      } catch (error) {
        fail(rendering ? "The PDF renderer could not start in this view."
          : error instanceof Error && error.message.includes("Refresh tools") ? error.message : "The paper file could not be loaded.");
      } finally {
        window.clearTimeout(timer);
      }
    }
    void load();
    return () => {
      if (task && !controller.signal.aborted) void task.destroy().catch(() => undefined);
      controller.abort();
      window.clearTimeout(timer);
      if (workerUrl) URL.revokeObjectURL(workerUrl);
    };
  }, [source]);
  return <div className="paper-reader" aria-label="Original PDF pages">
    {!pdf && <p className="paper-notice" role="status">{failure
      ? `Original pages could not be displayed. ${failure} Extracted text and the original source link are available.`
      : "Loading original PDF pages…"}</p>}
    {source.sections.map((section) => <PaperPage key={section.id} section={section} pdf={pdf} documentFailed={Boolean(failure)} />)}
  </div>;
}

function PaperPage({ section, pdf, documentFailed }: { section: Section; pdf?: PDFDocumentProxy; documentFailed: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const [nearby, setNearby] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const dimensions = section.page;

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setNearby(entry.isIntersecting), {
      root: element.closest(".reader"), rootMargin: "450px 0px",
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const frame = stage.current;
    const bitmap = canvas.current;
    const layer = text.current;
    if (!pdf || !nearby || !dimensions || !frame || !bitmap || !layer) return;
    let disposed = false;
    let generation = 0;
    let render: RenderTask | undefined;
    let textLayer: TextLayer | undefined;
    let previousWidth = 0;
    async function paint() {
      if (!pdf || !dimensions || !frame || !bitmap || !layer || disposed || !frame.clientWidth) return;
      if (previousWidth === frame.clientWidth) return;
      previousWidth = frame.clientWidth;
      const current = ++generation;
      render?.cancel();
      textLayer?.cancel();
      layer.replaceChildren();
      setReady(false);
      try {
        const page = await pdf.getPage(dimensions.number);
        if (disposed || current !== generation) return;
        const viewport = page.getViewport({ scale: previousWidth / dimensions.width });
        const outputScale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_500_000 / (viewport.width * viewport.height)));
        bitmap.width = Math.max(1, Math.floor(viewport.width * outputScale));
        bitmap.height = Math.max(1, Math.floor(viewport.height * outputScale));
        frame.style.setProperty("--total-scale-factor", String(viewport.scale * viewport.userUnit));
        render = page.render({
          canvas: bitmap,
          viewport,
          annotationMode: AnnotationMode.DISABLE,
          transform: [outputScale, 0, 0, outputScale, 0, 0],
        });
        textLayer = new TextLayer({ container: layer, textContentSource: page.streamTextContent(), viewport });
        await Promise.all([render.promise, textLayer.render()]);
        if (disposed || current !== generation) return;
        for (const [index, item] of textLayer.textDivs.entries()) item.dataset.pdfRun = String(index);
        setReady(true);
        setFailed(false);
      } catch {
        if (!disposed && current === generation) setFailed(true);
      }
    }
    const observer = new ResizeObserver(() => void paint());
    observer.observe(frame);
    return () => {
      disposed = true;
      observer.disconnect();
      render?.cancel();
      textLayer?.cancel();
      layer.replaceChildren();
      bitmap.width = 0;
      bitmap.height = 0;
      setReady(false);
    };
  }, [dimensions, nearby, pdf]);

  if (!dimensions) return null;
  const fallback = failed || documentFailed;
  return <section className="original-page" id={`reader-${section.id}`} data-source-section={section.id} data-pdf-page={dimensions.number}>
    <h2>{section.heading}</h2>
    <div className="paper-stage" ref={stage} style={{ aspectRatio: `${dimensions.width} / ${dimensions.height}` }}>
      <canvas ref={canvas} aria-label={`Original PDF page ${dimensions.number}`} aria-hidden={!ready} />
      <div ref={text} className="textLayer" aria-label={`Selectable text for page ${dimensions.number}`} hidden={!ready} />
      {!ready && <div className="paper-page-placeholder">
        {fallback ? <>
          <p>{section.text ? "Extracted text" : "Selectable text is unavailable for this page."}</p>
          {section.text && <p>{section.text}</p>}
        </> : <p>Original page {dimensions.number}</p>}
      </div>}
    </div>
    {ready && !section.text && <p className="paper-notice">Selectable text is unavailable for this page.</p>}
  </section>;
}
