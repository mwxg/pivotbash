import type { CellPosition } from "../cell";
import { cellBounds, type CellBounds } from "../ranges.ts";
import { formatReference, type CellReference } from "./references.ts";
import { rewriteReferences } from "./rewrite.ts";

// destination is the top-left cell of a move already checked against the sheet
export function redirectMovedReferences(
  formula: string,
  source: CellBounds,
  destination: CellPosition,
): string {
  const rowOffset = destination.rowIndex - source.firstRow;
  const columnOffset = destination.columnIndex - source.firstColumn;
  if (rowOffset === 0 && columnOffset === 0) return formula;

  function moved(reference: CellReference) {
    return formatReference({
      ...reference,
      rowIndex: reference.rowIndex + rowOffset,
      columnIndex: reference.columnIndex + columnOffset,
    });
  }

  function action(start: CellReference, end = start) {
    const area = cellBounds(start, end);
    if (area.firstRow >= source.firstRow && area.lastRow <= source.lastRow &&
        area.firstColumn >= source.firstColumn && area.lastColumn <= source.lastColumn) return "move";

    // A partial source overlap keeps its boundaries even when the destination covers it.
    if (area.firstRow <= source.lastRow && area.lastRow >= source.firstRow &&
        area.firstColumn <= source.lastColumn && area.lastColumn >= source.firstColumn) return "keep";

    if (area.firstRow >= destination.rowIndex && area.lastRow <= source.lastRow + rowOffset &&
        area.firstColumn >= destination.columnIndex && area.lastColumn <= source.lastColumn + columnOffset) {
      return "overwrite";
    }
    return "keep";
  }

  return rewriteReferences(formula, reference => {
    const result = action(reference);
    if (result === "move") return moved(reference);
    if (result === "overwrite") return "#REF!";
  }, {
    range(start, end) {
      const result = action(start, end);
      if (result === "move") return [moved(start), moved(end)];
      if (result === "overwrite") return "#REF!";
    },
  });
}
