import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getReaderAsset } from "./bridge.js";
import type { Source, SourceFigure } from "./types.js";

const FIGURE_MIME = "image/webp";

export function ReaderFigure({ imageSlot, controlSlot, source, figure, select }: {
  imageSlot?: HTMLElement;
  controlSlot: HTMLElement;
  source: Source;
  figure: SourceFigure;
  select: (figure: SourceFigure) => void;
}) {
  const [image, setImage] = useState<string>();
  useEffect(() => {
    if (!imageSlot || !source.assetIds?.includes(figure.id)) return;
    const controller = new AbortController();
    let imageUrl: string | undefined;
    void getReaderAsset(source, figure.id, FIGURE_MIME, controller.signal).then((chunks) => {
      if (controller.signal.aborted) return;
      imageUrl = URL.createObjectURL(new Blob(chunks, { type: FIGURE_MIME }));
      setImage(imageUrl);
    }).catch(() => undefined);
    return () => {
      controller.abort();
      if (imageUrl) URL.revokeObjectURL(imageUrl);
    };
  }, [figure.id, imageSlot, source]);

  return <>
    {image && imageSlot && createPortal(
      <img className="figure-reader-image" src={image} alt={figure.alt || figure.caption || "Source figure"} loading="lazy"
        onLoad={() => { imageSlot.classList.add("figure-image-loaded"); }}
        onError={() => { imageSlot.classList.remove("figure-image-loaded"); setImage(undefined); }} />, imageSlot,
    )}
    {createPortal(<span className="figure-reader-actions">
      <button className="text-link" type="button" onClick={() => select(figure)}>Discuss figure</button>
      <a href={figure.url} target="_blank" rel="noopener noreferrer">Original figure <span aria-hidden="true">↗</span></a>
    </span>, controlSlot)}
  </>;
}
