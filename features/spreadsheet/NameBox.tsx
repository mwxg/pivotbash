import { useWorksheetContext } from "./WorksheetContext";
import { cellAddress } from "./workbook";

export function NameBox() {
  const { state } = useWorksheetContext();
  const { firstRow, firstColumn, lastRow, lastColumn } = state.selectionBounds;
  const start = cellAddress(firstRow, firstColumn);
  const end = cellAddress(lastRow, lastColumn);

  return (
    <output
      aria-label="Selected range"
      className="shrink-0 whitespace-nowrap border border-panel-border bg-worksheet px-2 py-1 text-left font-mono text-sm text-cell-text sm:min-w-32"
    >
      {start === end ? start : `${start}:${end}`}
    </output>
  );
}
