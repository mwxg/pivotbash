// Native input offsets, with an exclusive end.
export type TextSelection = { start: number; end: number };

export type ReferenceInsertion = {
  draft: string;
  caret: number;
  referenceSpan: TextSelection;
};
