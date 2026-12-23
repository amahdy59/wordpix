import { useState } from "react";
import { resolveAssetUrl } from "../../../utils/assetUrl";
import { pronunciationImagePath, type FigmaPronunciationImage } from "./figmaPronunciationCatalog";

export function PronunciationWordImage({
  item,
  className,
}: {
  item: FigmaPronunciationImage;
  className: string;
}) {
  const imagePath = pronunciationImagePath(item.imageRef);
  const src = imagePath ? resolveAssetUrl(imagePath) : "";
  const [failedSource, setFailedSource] = useState<string | null>(null);
  return !src || failedSource === src ? (
    <span
      className={`${className} flex items-center justify-center bg-muted text-foreground`}
      lang="en"
      dir="ltr"
    >
      {item.label}
    </span>
  ) : (
    <img
      src={src}
      alt=""
      aria-hidden
      loading="lazy"
      onError={() => setFailedSource(src)}
      className={className}
    />
  );
}
