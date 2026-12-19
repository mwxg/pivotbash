import { NameBox } from "./NameBox";
import { Ribbon } from "./ribbon/Ribbon";
import { Worksheet } from "./Worksheet";
import { WorksheetContext } from "./WorksheetContext";
import { useWorksheet } from "./useWorksheet";
import { pasteCells, type Workbook } from "./workbook";

type WorkbookEditorProps = {
  workbook: Workbook;
  onWorkbookChange: (workbook: Workbook) => void;
  onSave?: (workbook: Workbook) => void;
  autoFocus?: boolean;
  showRibbon?: boolean;
};

export function WorkbookEditor(props: WorkbookEditorProps) {
  // reset transient worksheet state when a challenge becomes read-only
  return <WorksheetEditor key={String(props.workbook.editable)} {...props} />;
}

function WorksheetEditor({
  workbook, onWorkbookChange, onSave, autoFocus, showRibbon = true,
}: WorkbookEditorProps) {
  const controller = useWorksheet({
    editable: workbook.editable,
    autoFocus,
    sheet: workbook.sheets[0],
    onSave: onSave && ((pending) => {
      if (!pending) return onSave(workbook);
      const updated = pasteCells(workbook, 0, pending.rowIndex, pending.columnIndex, [[pending.cell]]);
      onWorkbookChange(updated);
      onSave(updated);
    }),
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
      <Worksheet />
    </WorksheetContext.Provider>
  );
}
