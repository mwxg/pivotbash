import { Worksheet } from "./Worksheet";
import { pasteCells, updateCell, type Workbook } from "./workbook";

type WorkbookEditorProps = {
  workbook: Workbook;
  onWorkbookChange: (workbook: Workbook) => void;
  onSave?: (workbook: Workbook) => void;
  autoFocus?: boolean;
};

export function WorkbookEditor({ workbook, onWorkbookChange, onSave, autoFocus }: WorkbookEditorProps) {
  return (
    <Worksheet
      key={String(workbook.editable)}
      editable={workbook.editable}
      autoFocus={autoFocus}
      sheet={workbook.sheets[0]}
      onSave={onSave && ((pending) => {
        if (!pending) return onSave(workbook);
        const updated = updateCell(workbook, 0, pending.rowIndex, pending.columnIndex, pending.value);
        onWorkbookChange(updated);
        onSave(updated);
      })}
      onCellChange={(rowIndex, columnIndex, value) => {
        onWorkbookChange(updateCell(workbook, 0, rowIndex, columnIndex, value));
      }}
      onWriteCells={(rowIndex, columnIndex, block, cutSource) => {
        onWorkbookChange(pasteCells(workbook, 0, rowIndex, columnIndex, block, cutSource));
      }}
    />
  );
}
