import { useEffectEvent, useLayoutEffect, useRef, type RefObject } from "react";
import type { CellBounds } from "../ranges";
import { measureRange } from "./geometry";

type Props = {
  table: RefObject<HTMLTableElement | null>;
  bounds: CellBounds;
};

export function SelectionOverlay({ table, bounds }: Props) {
  const outline = useRef<HTMLSpanElement>(null);

  const positionOutline = useEffectEvent(() => {
    const element = outline.current;
    if (!element || !table.current) return;
    const box = measureRange(table.current, bounds);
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
    positionOutline();
  });

  useLayoutEffect(() => {
    if (!table.current) return;
    const observer = new ResizeObserver(() => positionOutline());
    observer.observe(table.current);
    return () => observer.disconnect();
  }, [table]);

  return (
    <span
      ref={outline}
      aria-hidden="true"
      hidden
      className="pointer-events-none absolute z-10 border-2 border-worksheet-selection"
    />
  );
}
