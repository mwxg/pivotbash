import { ClipboardPaste, Copy, Scissors } from "lucide-react";
import { RibbonButton } from "../../RibbonButton";
import { RibbonGroup } from "../../RibbonGroup";

export function ClipboardGroup() {
  return (
    <RibbonGroup label="Clipboard">
      <RibbonButton icon={ClipboardPaste} label="Paste" shortcut="Ctrl+V" large showLabel />
      <div className="flex flex-col">
        <RibbonButton icon={Copy} label="Copy" shortcut="Ctrl+C" />
        <RibbonButton icon={Scissors} label="Cut" shortcut="Ctrl+X" />
      </div>
    </RibbonGroup>
  );
}
