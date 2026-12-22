import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import { cellBounds, type CellBounds } from "../ranges";
import type { CellPosition } from "../cell";
import { subtractRange } from "./selection";
import { measureRange } from "./geometry";

type Props = {
  table: RefObject<HTMLTableElement | null>;
  bounds: CellBounds;
  activeCell: CellPosition;
};

export function SelectionOverlay({ table, bounds, activeCell }: Props) {
  const outline = useRef<HTMLSpanElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);
  const strips = subtractRange(bounds, cellBounds(activeCell, activeCell));

  const positionSelection = useEffectEvent(() => {
    const element = outline.current;
    const grid = table.current;
    if (!element || !grid) return;
    const box = measureRange(grid, bounds);
    const rectangles = strips.map(strip => measureRange(grid, strip));
    rectangles.forEach((rect, index) => {
      const fill = fills.current[index];
      if (!fill) return;
      fill.hidden = !box || !rect;
      if (rect) Object.assign(fill.style, {
        left: `${rect.x}px`, top: `${rect.y}px`,
        width: `${rect.width}px`, height: `${rect.height}px`,
      });
    });
    element.hidden = !box;
    if (!box) return;

    // Match the old -inset-0.5 decoration around the cell content box.
    Object.assign(element.style, {
      left: `${box.x - 2}px`,
      top: `${box.y - 2}px`,
      width: `${box.width + 4}px`,
      height: `${box.height + 4}px`,
    });
  });

  // Drafts and cell edits can redistribute column widths without changing
  // the table's total width. Measure after React commits, before paint.
  useLayoutEffect(() => {
    positionSelection();
  });

  useLayoutEffect(() => {
    if (!table.current) return;
    const observer = new ResizeObserver(() => positionSelection());
    observer.observe(table.current);
    return () => observer.disconnect();
  }, [table]);

  return (
    <>
      {strips.map((_, index) => (
        <span
          key={index}
          ref={node => { fills.current[index] = node; }}
          aria-hidden="true"
          hidden
          className="pointer-events-none absolute z-1 bg-range-fill opacity-(--worksheet-fill-opacity) mix-blend-darken"
        />
      ))}
      <span
        ref={outline}
        aria-hidden="true"
        hidden
        className="pointer-events-none absolute z-10 border-2 border-worksheet-selection"
      />
    </>
  );
}
