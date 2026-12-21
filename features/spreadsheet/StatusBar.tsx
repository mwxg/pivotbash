import { useWorksheetContext } from "./WorksheetContext";

const modeLabels = { enter: "Enter", edit: "Edit", point: "Point" };

export function StatusBar() {
  const { state } = useWorksheetContext();
  const { edit, statusMessage } = state;
  const mode = edit ? modeLabels[edit.mode] : "Ready";

  return (
    <p role="status" className="min-h-7 shrink-0 border-t border-divider bg-panel px-2 py-1 text-sm text-muted">
      {statusMessage || mode}
    </p>
  );
}
