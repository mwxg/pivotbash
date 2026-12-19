import { ClipboardPaste, Copy, Scissors } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { readSystemClipboard, writeSystemClipboard } from "../../../clipboard";
import { useWorksheetContext } from "../../../WorksheetContext";
import { RibbonButton } from "../../RibbonButton";
import { RibbonGroup } from "../../RibbonGroup";

export function ClipboardGroup() {
  const { state, actions } = useWorksheetContext();
  const { editable, edit, sheet, selection, clipboardRange } = state;
  const [pending, setPending] = useState(false);
  const disabled = !editable || Boolean(edit) || pending;
  const operation = useRef<"copy" | "cut" | "paste" | null>(null);

  // A permission prompt can outlive the selection or even the workbook.
  useLayoutEffect(() => {
    return () => { operation.current = null; };
  }, [clipboardRange]);

  useLayoutEffect(() => {
    return () => {
      if (operation.current === "paste") operation.current = null;
    };
  }, [sheet, selection, edit]);

  async function run(command: "copy" | "cut" | "paste") {
    if (disabled) return;
    actions.focusWorksheet();
    setPending(true);
    operation.current = command;
    try {
      if (command === "paste") {
        const payload = await readSystemClipboard();
        if (!operation.current) return;
        if (payload) actions.pasteBlock(payload);
        else actions.reportClipboardMessage("No cells or text to paste.");
      } else {
        const write = actions.prepareClipboardWrite(command);
        if (!write) return;
        await writeSystemClipboard(write.payload);
        if (operation.current) write.markWritten();
      }
    } catch {
      if (!operation.current) return;
      const shortcut = { copy: "C", cut: "X", paste: "V" }[command];
      actions.reportClipboardMessage(
        `Clipboard access unavailable. Try Ctrl+${shortcut} or Cmd+${shortcut}.`,
      );
    } finally {
      operation.current = null;
      setPending(false);
    }
  }

  return (
    <RibbonGroup label="Clipboard">
      <RibbonButton
        icon={ClipboardPaste}
        label="Paste"
        shortcut="Ctrl+V"
        large
        showLabel
        disabled={disabled}
        onClick={() => run("paste")}
      />
      <div className="flex flex-col">
        <RibbonButton
          icon={Copy}
          label="Copy"
          shortcut="Ctrl+C"
          disabled={disabled}
          onClick={() => run("copy")}
        />
        <RibbonButton
          icon={Scissors}
          label="Cut"
          shortcut="Ctrl+X"
          disabled={disabled}
          onClick={() => run("cut")}
        />
      </div>
    </RibbonGroup>
  );
}
