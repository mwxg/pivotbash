import { memo, type ChangeEvent } from "react";
import type { CellBounds } from "./ranges";
import { cellAddress, displayCellValue, resolveAlignment, type Cell, type CellPosition } from "./workbook";

type WorksheetRowProps = {
  highlights?: "all" | CellBounds[];
  row: Cell[];
  rowIndex: number;
  activeColumn?: number;
  editColumn?: number;
  draft?: string;
  focusEditor: (input: HTMLInputElement | null) => void;
  captureSelection: (input: HTMLInputElement) => void;
  mountButton: (button: HTMLButtonElement | null) => void;
  mountActiveButton: (button: HTMLButtonElement | null) => void;
  onDraftChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

const cellClass = "absolute inset-0 block h-full w-full border-0 bg-transparent px-px whitespace-pre text-cell-text focus:outline-none";
const alignmentClasses: Record<ReturnType<typeof resolveAlignment>, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export function getCellButton(target: EventTarget): { button: HTMLButtonElement; position: CellPosition } | null {
  if (!(target instanceof HTMLButtonElement)) return null;

  const { row, column } = target.dataset;
  if (row === undefined || column === undefined) return null;

  return { button: target, position: { rowIndex: Number(row), columnIndex: Number(column) } };
}

export const WorksheetRow = memo(function WorksheetRow({
  selection, ...cells
}: WorksheetRowProps & { selection: "none" | "partial" | "whole" }) {
  const { rowIndex } = cells;
  const headerBackground = selection === "whole"
    ? "bg-worksheet-selection-header"
    : selection === "none" ? "bg-worksheet" : "bg-range-fill";

  return (
    <tr>
      <th
        scope="row"
        className={`sticky left-0 z-30 min-w-8 ${headerBackground} ${
          selection !== "none"
            ? "after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:border-r-2 after:border-worksheet-selection"
            : ""
        }`}
      >
        <button
          type="button"
          tabIndex={-1}
          data-header="row"
          data-index={rowIndex}
          aria-label={`Select row ${rowIndex + 1}`}
          className="block h-6 w-full select-none hover:bg-nav-highlight"
        >
          {rowIndex + 1}
        </button>
      </th>
      <RowCells {...cells} />
    </tr>
  );
});

const RowCells = memo(function RowCells({
  highlights,
  row,
  rowIndex,
  activeColumn,
  editColumn,
  draft,
  focusEditor,
  captureSelection,
  mountButton,
  mountActiveButton,
  onDraftChange,
}: WorksheetRowProps) {
  return (
    <>
      {row.map((cell, columnIndex) => {
        const isActive = columnIndex === activeColumn;
        const highlighted = highlights === "all" || highlights?.some(range =>
          rowIndex >= range.firstRow && rowIndex <= range.lastRow &&
          columnIndex >= range.firstColumn && columnIndex <= range.lastColumn
        );
        const address = cellAddress(rowIndex, columnIndex);
        const displayValue = displayCellValue(cell);
        const alignedCellClass = `${cellClass} ${alignmentClasses[resolveAlignment(cell)]}`;
        const isEditing = columnIndex === editColumn;

        return (
          <td
            key={columnIndex}
            className={`relative border border-gridline p-0 ${highlighted ? "bg-validation-fill" : ""}`}
          >
            <div className="relative">
              <span aria-hidden="true" className="invisible block h-[24px] min-w-[72px] px-px whitespace-pre">
                {isEditing ? (
                  <span className="grid">
                    <span className="col-start-1 row-start-1">{displayValue}</span>
                    <span className="col-start-1 row-start-1 pr-1">{draft}</span>
                  </span>
                ) : displayValue}
              </span>
              {isEditing ? (
                <input
                  ref={focusEditor}
                  type="text"
                  aria-label={`Edit ${address}`}
                  value={draft}
                  onFocus={event => captureSelection(event.currentTarget)}
                  onSelect={event => captureSelection(event.currentTarget)}
                  onChange={onDraftChange}
                  className={`${cellClass} w-full text-left`}
                />
              ) : (
                <button
                  ref={isActive ? mountActiveButton : mountButton}
                  type="button"
                  tabIndex={isActive ? 0 : -1}
                  data-row={rowIndex}
                  data-column={columnIndex}
                  aria-label={`${address}, ${cell.value === null && !cell.formula ? "blank" : displayValue}`}
                  className={`${alignedCellClass} overflow-hidden`}
                >
                  {displayValue}
                </button>
              )}
            </div>
          </td>
        );
      })}
    </>
  );
});
