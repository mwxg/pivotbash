import { NameBox } from "./NameBox";
import { Ribbon } from "./ribbon/Ribbon";
import { Worksheet } from "./Worksheet";
import { WorksheetContext } from "./WorksheetContext";
import { useWorksheet } from "./useWorksheet";
import { pasteCells, type PendingEdit, type Workbook } from "./workbook";

type WorkbookEditorProps = {
  workbook: Workbook;
  validationRanges?: string[];
  onWorkbookChange: (workbook: Workbook) => void;
  onSave?: (workbook: Workbook, pending: PendingEdit | null) => void;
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
    onCellChange(rowIndex, columnIndex, cell) {
      onWorkbookChange(pasteCells(workbook, 0, rowIndex, columnIndex, [[cell]]));
    },
    onWriteCells(rowIndex, columnIndex, block, cutSource) {
      onWorkbookChange(pasteCells(workbook, 0, rowIndex, columnIndex, block, cutSource));
    },
  });

  return (
    <WorksheetContext.Provider value={controller}>
      {showRibbon && workbook.editable && (
        <>
          <Ribbon />
          <NameBox />
        </>
      )}
      <Worksheet validationRanges={validationRanges} />
    </WorksheetContext.Provider>
  );
}
