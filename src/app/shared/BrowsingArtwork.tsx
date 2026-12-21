/* eslint-disable jsx-a11y/no-noninteractive-element-interactions -- Decorative image load failures need an onError handler to show the same-size icon fallback. */
import { useState } from "react";
import {
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Heart,
  Home,
  Leaf,
  Palette,
  Shapes,
  UsersRound,
  Utensils,
  Hash,
  Headphones,
} from "lucide-react";
import { useBrowsingArtworkMode, type BrowsingArtworkMode } from "./browsingArtworkPreference";

const UNIT_ICONS = {
  "numbers-counting": Hash,
  pronunciation: Headphones,
  colors: Palette,
  "shapes-geometry": Shapes,
  "basic-emotions": Heart,
  family: UsersRound,
  bedroom: Home,
  bathroom: Home,
  kitchen: Utensils,
  office: Briefcase,
  "bus-station": Bus,
  "train-station": Bus,
  "gas-station": Car,
  garden: Leaf,
  farm: Leaf,
  forest: Leaf,
} as const;

interface Props {
  unitId: string;
  imageSrc?: string;
  mode?: BrowsingArtworkMode;
  className?: string;
  eager?: boolean;
}
type ArtworkFrameProps = Omit<Props, "mode"> & { mode: BrowsingArtworkMode };

export function BrowsingArtwork({ unitId, imageSrc, mode, className = "", eager = false }: Props) {
  if (mode) {
    return (
      <ArtworkFrame
        unitId={unitId}
        imageSrc={imageSrc}
        mode={mode}
        className={className}
        eager={eager}
      />
    );
  }

  return (
    <DeviceArtworkFrame unitId={unitId} imageSrc={imageSrc} className={className} eager={eager} />
  );
}

function DeviceArtworkFrame(props: Omit<Props, "mode">) {
  const mode = useBrowsingArtworkMode();
  return <ArtworkFrame {...props} mode={mode} />;
}

function ArtworkFrame({
  unitId,
  imageSrc,
  mode,
  className = "",
  eager = false,
}: ArtworkFrameProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const Icon = UNIT_ICONS[unitId as keyof typeof UNIT_ICONS] ?? BookOpen;
  const showPhoto = mode === "photos" && Boolean(imageSrc) && failedSrc !== imageSrc;

  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary text-primary ${className}`}
      aria-hidden="true"
    >
      {(!showPhoto || loadedSrc !== imageSrc) && <Icon className="size-1/2" aria-hidden="true" />}
      {showPhoto && (
        <img
          key={imageSrc}
          src={imageSrc}
          alt=""
          width={320}
          height={240}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onLoad={() => setLoadedSrc(imageSrc ?? null)}
          onError={() => setFailedSrc(imageSrc ?? null)}
          className={`absolute inset-0 size-full object-cover ${loadedSrc === imageSrc ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </span>
  );
}
