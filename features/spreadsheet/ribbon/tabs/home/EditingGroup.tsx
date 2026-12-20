import { PanelLeftOpen, PanelTopOpen } from "lucide-react";
import { useWorksheetContext } from "../../../WorksheetContext";
import { RibbonButton } from "../../RibbonButton";
import { RibbonGroup } from "../../RibbonGroup";

export function EditingGroup() {
  const { state, actions } = useWorksheetContext();
  const disabled = !state.editable || Boolean(state.edit);

  return (
    <RibbonGroup label="Editing">
      <div className="mx-auto flex flex-col">
        <RibbonButton
          icon={PanelTopOpen}
          label="Fill Down"
          shortcut="Ctrl+D"
          disabled={disabled}
          onClick={actions.fillDown}
        />
        <RibbonButton
          icon={PanelLeftOpen}
          label="Fill Right"
          shortcut="Ctrl+R"
          disabled={disabled}
          onClick={actions.fillRight}
        />
      </div>
    </RibbonGroup>
  );
}
