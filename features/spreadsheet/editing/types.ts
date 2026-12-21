import type { CellPosition, PendingEdit } from "../cell";

type TextEditMode = "enter" | "edit";

export type CellEdit = PendingEdit & (
  | { mode: TextEditMode }
  | {
      mode: "point";
      previousMode: TextEditMode;
      point: { anchor: CellPosition; extent: CellPosition; referenceSpan: TextSelection };
    }
);

// Native input offsets, with an exclusive end.
export type TextSelection = { start: number; end: number };

export type ReferenceInsertion = {
  draft: string;
  caret: number;
  referenceSpan: TextSelection;
};
