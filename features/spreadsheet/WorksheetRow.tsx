import { memo, type ChangeEvent } from "react";
import type { CellBounds } from "./ranges";
import { cellAddress, displayCellValue, resolveAlignment, type Cell, type CellPosition } from "./workbook";

type WorksheetRowProps = {
  highlights?: "all" | CellBounds[];
  row: Cell[];
  rowIndex: number;
  activeColumn?: number;
  selectedFirst?: number;
  selectedLast?: number;
  selectedTop: boolean;
  selectedBottom: boolean;
  referenceFirst?: number;
  referenceLast?: number;
  referenceTop: boolean;
  referenceBottom: boolean;
  clipboardFirst?: number;
  clipboardLast?: number;
  clipboardTop: boolean;
  clipboardBottom: boolean;
  editColumn?: number;
  draft?: string;
  focusEditor: (input: HTMLInputElement | null) => void;
  captureSelection: (input: HTMLInputElement) => void;
  focusSelectedCell: (button: HTMLButtonElement | null) => void;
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

function containsColumn(column: number, first?: number, last?: number): boolean {
  return first !== undefined && last !== undefined && column >= first && column <= last;
}

function outlineEdges(
  column: number,
  first: number | undefined,
  last: number | undefined,
  top: boolean,
  bottom: boolean,
  width: 1 | 2,
) {
  if (!containsColumn(column, first, last)) return "";

  return [
    top && (width === 1 ? "border-t" : "border-t-2"),
    bottom && (width === 1 ? "border-b" : "border-b-2"),
    column === first && (width === 1 ? "border-l" : "border-l-2"),
    column === last && (width === 1 ? "border-r" : "border-r-2"),
  ].filter(Boolean).join(" ");
}

export const WorksheetRow = memo(function WorksheetRow({
  highlights,
  row,
  rowIndex,
  activeColumn,
  selectedFirst,
  selectedLast,
  selectedTop,
  selectedBottom,
  referenceFirst,
  referenceLast,
  referenceTop,
  referenceBottom,
  clipboardFirst,
  clipboardLast,
  clipboardTop,
  clipboardBottom,
  editColumn,
  draft,
  focusEditor,
  captureSelection,
  focusSelectedCell,
  onDraftChange,
}: WorksheetRowProps) {
  const selectedWholeRow = selectedFirst === 0 && selectedLast === row.length - 1;
  const headerBackground = selectedWholeRow
    ? "bg-worksheet-selection-header"
    : selectedFirst === undefined ? "bg-worksheet" : "bg-range-fill";

  return (
    <tr>
      <th
        scope="row"
        className={`sticky left-0 z-30 min-w-8 ${headerBackground} ${
          selectedFirst !== undefined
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
      {row.map((cell, columnIndex) => {
        const isActive = columnIndex === activeColumn;
        const isSelected = containsColumn(columnIndex, selectedFirst, selectedLast);
        const highlighted = highlights === "all" || highlights?.some(range =>
          rowIndex >= range.firstRow && rowIndex <= range.lastRow &&
          containsColumn(columnIndex, range.firstColumn, range.lastColumn)
        );
        const referenced = containsColumn(columnIndex, referenceFirst, referenceLast);
        const background = referenced ? "bg-formula-reference/10" :
          isSelected && !isActive ? "bg-range-fill" : highlighted ? "bg-validation-fill" : "";
        const referenceEdges = referenced && outlineEdges(columnIndex, referenceFirst, referenceLast, referenceTop, referenceBottom, 2);
        const selectedEdges = outlineEdges(columnIndex, selectedFirst, selectedLast, selectedTop, selectedBottom, 2);
        const clipboardEdges = outlineEdges(columnIndex, clipboardFirst, clipboardLast, clipboardTop, clipboardBottom, 1);
        const address = cellAddress(rowIndex, columnIndex);
        const displayValue = displayCellValue(cell);
        const alignedCellClass = `${cellClass} ${alignmentClasses[resolveAlignment(cell)]}`;
        const isEditing = columnIndex === editColumn;

        return (
          <td
            key={columnIndex}
            className={`relative border border-gridline p-0 ${background}`}
          >
            <div className="relative">
              {referenceEdges && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-px z-5 border-formula-reference ${referenceEdges}`}
                />
              )}
              {selectedEdges && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute -inset-0.5 z-10 border-worksheet-selection ${selectedEdges}`}
                />
              )}
              {clipboardEdges && (
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-px z-20 border-dashed border-worksheet-selection ${clipboardEdges}`}
                />
              )}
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
                  ref={isActive ? focusSelectedCell : undefined}
                  type="button"
                  tabIndex={isActive ? 0 : -1}
                  data-row={rowIndex}
                  data-column={columnIndex}
                  aria-label={`${address}, ${cell.value === null && !cell.formula ? "blank" : displayValue}`}
                  aria-pressed={isSelected}
                  className={`${alignedCellClass} overflow-hidden`}
                >
                  {displayValue}
                </button>
              )}
            </div>
          </td>
        );
      })}
    </tr>
  );
});
