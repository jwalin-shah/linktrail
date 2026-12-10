import { Worker } from "node:worker_threads";
import sharp from "sharp";

export const PDF_BYTES = 6_000_000;
export const FIGURE_INPUT_BYTES = 1_500_000;
export const ASSET_CHUNK = 196_608;

export type ReaderAsset = {
  id: string;
  mime: "application/pdf" | "image/webp";
  base64: string;
};

type PdfInfo = {
  pages: { width: number; height: number; text: string }[];
  title?: string;
  author?: string;
};

export function indexPdf(body: Buffer, signal: AbortSignal): Promise<PdfInfo> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    const data = Uint8Array.from(body);
    const worker = new Worker(new URL("./pdf-index.mjs", import.meta.url), {
      workerData: data,
      transferList: [data.buffer],
      execArgv: [],
      resourceLimits: { maxOldGenerationSizeMb: 128 },
    });
    const abort = () => {
      void worker.terminate();
      reject(signal.reason);
    };
    signal.addEventListener("abort", abort, { once: true });
    worker.once("message", resolve);
    worker.once("error", reject);
    worker.once("exit", (code) => {
      signal.removeEventListener("abort", abort);
      reject(new Error(`PDF index worker exited: ${code}`));
    });
  });
}

export async function encodeFigure(data: Buffer, contentType: string) {
  if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(contentType)) return undefined;
  const isRaster = data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ||
    (data[0] === 255 && data[1] === 216 && data[2] === 255) ||
    (data.toString("ascii", 0, 4) === "RIFF" && data.toString("ascii", 8, 12) === "WEBP") ||
    /^GIF8[79]a$/.test(data.toString("ascii", 0, 6));
  if (!isRaster) return undefined;
  const raster = await sharp(data, { limitInputPixels: 8_000_000 })
    .rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 }).timeout({ seconds: 3 }).toBuffer();
  return raster.length <= 360_000 ? raster : undefined;
}
