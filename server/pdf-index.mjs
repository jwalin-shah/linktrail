import { parentPort, workerData } from "node:worker_threads";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const task = getDocument({
  data: workerData,
  enableXfa: false,
  disableFontFace: true,
  isOffscreenCanvasSupported: false,
  maxImageSize: 6_000_000,
  useWasm: false,
  verbosity: 0,
});
try {
  const pdf = await task.promise;
  if (pdf.numPages < 1 || pdf.numPages > 60) throw new Error("PDF page limit");
  const pages = [];
  let textBytes = 0;
  for (let number = 1; number <= pdf.numPages; number++) {
    const page = await pdf.getPage(number);
    const { width, height } = page.getViewport({ scale: 1 });
    if (![width, height].every((value) => Number.isFinite(value) && value > 0 && value <= 5000)
      || width / height > 10 || height / width > 10) throw new Error("PDF page dimensions");
    const { items } = await page.getTextContent();
    const text = items.map((item) => "str" in item ? item.str : "").join(" ").replace(/\s+/gu, " ").trim();
    textBytes += Buffer.byteLength(text);
    if (textBytes > 400_000) throw new Error("PDF text limit");
    pages.push({ width, height, text });
    page.cleanup();
  }
  const { info } = await pdf.getMetadata();
  parentPort.postMessage({
    pages,
    title: typeof info.Title === "string" ? info.Title.trim().slice(0, 300) : undefined,
    author: typeof info.Author === "string" ? info.Author.trim().slice(0, 400) : undefined,
  });
} finally {
  await task.destroy();
}
