import { fillCells } from "./fill";
import { StatusBar } from "./StatusBar";
import { Ribbon } from "./ribbon/Ribbon";
import { Worksheet } from "./Worksheet";
import { WorksheetContext } from "./WorksheetContext";
import { useWorksheet } from "./useWorksheet";
import { pasteCells, type PendingEdit, type Workbook } from "./workbook";

type WorkbookEditorProps = {
  workbook: Workbook;
  validationRanges?: string[];
  onWorkbookChange: (workbook: Workbook) => void;
  onSave?: (workbook: Workbook, pending: PendingEdit | null) => string | undefined;
  autoFocus?: boolean;
  showRibbon?: boolean;
};

export function WorkbookEditor(props: WorkbookEditorProps) {
  // reset transient worksheet state when a challenge becomes read-only
  return <WorksheetEditor key={String(props.workbook.editable)} {...props} />;
}

function WorksheetEditor({
  workbook, validationRanges, onWorkbookChange, onSave, autoFocus, showRibbon = true,
}: WorkbookEditorProps) {
  const controller = useWorksheet({
    editable: workbook.editable,
    autoFocus,
    sheet: workbook.sheets[0],
    onSave: onSave && ((pending) => onSave(workbook, pending)),
    onFill(bounds, direction) {
      const updated = fillCells(workbook, 0, bounds, direction);
      if (updated !== workbook) onWorkbookChange(updated);
    },
    onCellChange(rowIndex, columnIndex, cell) {
      onWorkbookChange(pasteCells(workbook, 0, rowIndex, columnIndex, [[cell]]));
    },
    onWriteCells(rowIndex, columnIndex, block, cutSource) {
      onWorkbookChange(pasteCells(workbook, 0, rowIndex, columnIndex, block, cutSource));
    },
  });

  return (
    <WorksheetContext.Provider value={controller}>
      {showRibbon && workbook.editable && <Ribbon />}
      <Worksheet validationRanges={validationRanges} showFormulaBar={showRibbon} />
      {workbook.editable && <StatusBar />}
    </WorksheetContext.Provider>
  );
}
