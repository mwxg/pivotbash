import { useWorksheetContext } from "./WorksheetContext";

const modeLabels = { enter: "Enter", edit: "Edit" };

export function StatusBar() {
  const { state } = useWorksheetContext();
  const { edit, pasteMessage } = state;
  const mode = edit ? modeLabels[edit.mode] : "Ready";

  return (
    <p role="status" className="min-h-7 shrink-0 border-t border-divider bg-panel px-2 py-1 text-sm text-muted">
      {pasteMessage || mode}
    </p>
  );
}
