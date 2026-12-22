import { useEffectEvent, useLayoutEffect, useRef, type CSSProperties, type RefObject } from "react";
import type { worksheetReferences } from "../editing/reference-highlighting";
import { cellBounds, type CellBounds } from "../ranges";
import type { CellPosition } from "../cell";
import { subtractRange } from "./selection";
import { measureRange } from "./geometry";

type Props = {
  table: RefObject<HTMLTableElement | null>;
  bounds: CellBounds;
  activeCell: CellPosition;
  clipboard?: CellBounds;
  references: ReturnType<typeof worksheetReferences>;
};

type Layer = {
  bounds: CellBounds;
  inset: number;
  className: string;
  style?: CSSProperties;
};

export function WorksheetOverlays({ table, bounds, activeCell, clipboard, references }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const layers: Layer[] = subtractRange(bounds, cellBounds(activeCell, activeCell)).map(strip => ({
    bounds: strip,
    inset: 0,
    className: "z-1 bg-range-fill opacity-(--worksheet-fill-opacity) mix-blend-darken",
  }));
  layers.push({ bounds, inset: -2, className: "z-10 border-2 border-worksheet-selection" });
  if (clipboard) {
    layers.push({
      bounds: clipboard,
      inset: 1,
      className: "z-20 border border-dashed border-worksheet-selection",
    });
  }
  for (const reference of references) {
    const { active, color, fills, showBottom, showRight } = reference;
    for (const fill of fills) {
      layers.push({
        bounds: fill,
        inset: 0,
        className: "z-2",
        style: {
          backgroundColor: color,
          opacity: active ? "var(--formula-reference-active-opacity)" : "var(--formula-reference-opacity)",
        },
      });
    }
    layers.push({
      bounds: reference.bounds,
      inset: -1,
      className: active ? "z-6 border-3" : "z-5 border-2",
      style: {
        borderColor: color,
        borderBottomWidth: showBottom ? undefined : 0,
        borderRightWidth: showRight ? undefined : 0,
      },
    });
  }

  const positionLayers = useEffectEvent(() => {
    const grid = table.current;
    const elements = container.current?.children;
    if (!grid || !elements) return;

    // Read every range before writing styles to avoid repeated layout passes.
    const boxes = layers.map(layer => measureRange(grid, layer.bounds));
    boxes.forEach((box, index) => {
      const element = elements[index] as HTMLSpanElement;
      element.hidden = !box;
      if (!box) return;
      const { inset } = layers[index];
      Object.assign(element.style, {
        left: `${box.x + inset}px`,
        top: `${box.y + inset}px`,
        width: `${box.width - 2 * inset}px`,
        height: `${box.height - 2 * inset}px`,
      });
    });
  });

  // Drafts can redistribute columns without changing the table's total width.
  useLayoutEffect(() => {
    positionLayers();
  });

  useLayoutEffect(() => {
    if (!table.current) return;
    const observer = new ResizeObserver(() => positionLayers());
    observer.observe(table.current);
    return () => observer.disconnect();
  }, [table]);

  return (
    <div ref={container} aria-hidden="true" className="pointer-events-none contents">
      {layers.map((layer, index) => (
        <span key={index} hidden className={`absolute ${layer.className}`} style={layer.style} />
      ))}
    </div>
  );
}
