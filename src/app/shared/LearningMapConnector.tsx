import { useEffect, useState, type RefObject } from "react";

interface Props {
  listRef: RefObject<HTMLOListElement | null>;
  unitKeys: string;
}

interface RouteGeometry {
  width: number;
  height: number;
  path: string;
}

export function LearningMapConnector({ listRef, unitKeys }: Props) {
  const [route, setRoute] = useState<RouteGeometry | null>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      const listRect = list.getBoundingClientRect();
      const anchors = Array.from(list.querySelectorAll<HTMLElement>("[data-map-anchor]"));
      const points = anchors.map((anchor) => {
        const rect = anchor.getBoundingClientRect();
        return {
          x: rect.left + rect.width / 2 - listRect.left,
          y: rect.top + rect.height / 2 - listRect.top,
        };
      });
      const path = points.reduce((value, point, index) => {
        if (index === 0) return `M ${point.x} ${point.y}`;
        const previous = points[index - 1];
        const middleY = (previous.y + point.y) / 2;
        return `${value} C ${previous.x} ${middleY}, ${point.x} ${middleY}, ${point.x} ${point.y}`;
      }, "");
      setRoute({ width: listRect.width, height: listRect.height, path });
    };

    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(list);
    list.querySelectorAll("[data-map-anchor]").forEach((anchor) => observer?.observe(anchor));
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [listRef, unitKeys]);

  if (!route || route.width === 0 || route.height === 0) return null;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${route.width} ${route.height}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 size-full overflow-visible text-primary/35"
    >
      <path
        d={route.path}
        fill="none"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
