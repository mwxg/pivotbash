import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";
import type { CellPosition } from "../cell";
import type { CellBounds } from "../ranges";
import { subtractRange } from "./selection";

function includes(bounds: CellBounds, row: number, column: number) {
  return row >= bounds.firstRow && row <= bounds.lastRow &&
    column >= bounds.firstColumn && column <= bounds.lastColumn;
}

function mark(table: HTMLTableElement, strips: CellBounds[], pressed: boolean) {
  const rows = table.tBodies[0].rows;
  for (const strip of strips) {
    for (let r = strip.firstRow; r <= strip.lastRow; r++) {
      const cells = rows[r]?.cells;
      for (let c = strip.firstColumn; c <= strip.lastColumn; c++) {
        // Column zero is the row header. An editing cell has no button.
        cells?.[c + 1]?.querySelector("button")?.setAttribute("aria-pressed", String(pressed));
      }
    }
  }
}

export function useSelectionButtons(
  table: RefObject<HTMLTableElement | null>,
  bounds: CellBounds,
  activeCell: CellPosition,
  focusSelectedCell: (button: HTMLButtonElement | null) => void,
) {
  const previous = useRef(bounds);
  const activePressed = includes(bounds, activeCell.rowIndex, activeCell.columnIndex);

  // Initialize newly mounted buttons (including after editing) before applying
  // the membership changes for this commit. React never writes this attribute.
  const mountButton = useCallback((button: HTMLButtonElement | null) => {
    if (!button) return;
    const { row, column } = button.dataset;
    button.ariaPressed = String(includes(previous.current, Number(row), Number(column)));
  }, []);

  const mountActiveButton = useCallback((button: HTMLButtonElement | null) => {
    if (button) button.ariaPressed = String(activePressed);
    focusSelectedCell(button);
  }, [activePressed, focusSelectedCell]);

  useLayoutEffect(() => {
    if (!table.current) return;
    mark(table.current, subtractRange(previous.current, bounds), false);
    mark(table.current, subtractRange(bounds, previous.current), true);
    previous.current = bounds;
  }, [table, bounds]);

  return { mountButton, mountActiveButton };
}
