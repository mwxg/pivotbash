"use client";

import { LockKeyhole } from "lucide-react";
import { WorkbookEditor } from "./WorkbookEditor";
import type { Workbook } from "./workbook";

type WorkbookPreviewProps = {
  workbook: Workbook;
  validationRanges?: string[];
  label: string;
};

export function WorkbookPreview({ workbook, label, validationRanges }: WorkbookPreviewProps) {
  return (
    <figure className="min-w-0 border border-panel-border">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-panel-border bg-panel px-4 py-3">
        <span className="font-semibold text-heading">{label}</span>
        <span className="inline-flex items-center gap-1.5 font-mono text-sm text-muted">
          <LockKeyhole size={14} aria-hidden />
          Read-only
        </span>
      </figcaption>
      <div className="flex max-h-[70vh] flex-col">
        <WorkbookEditor
          workbook={{ ...workbook, editable: false }}
          validationRanges={validationRanges}
          onWorkbookChange={() => {}}
        />
      </div>
    </figure>
  );
}
