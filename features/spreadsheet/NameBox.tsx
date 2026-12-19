import { useWorksheetContext } from "./WorksheetContext";
import { cellAddress } from "./workbook";

export function NameBox() {
  const { state } = useWorksheetContext();
  const { firstRow, firstColumn, lastRow, lastColumn } = state.selectionBounds;
  const start = cellAddress(firstRow, firstColumn);
  const end = cellAddress(lastRow, lastColumn);

  return (
    <div className="mb-2 shrink-0 border-x border-b border-divider bg-panel p-1">
      <output
        aria-label="Selected range"
        className="block w-fit min-w-32 border border-panel-border bg-worksheet px-2 py-1 text-left font-mono text-sm text-cell-text"
      >
        {start === end ? start : `${start}:${end}`}
      </output>
    </div>
  );
}
