import type { ReactNode } from "react";

export function RibbonGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex shrink-0 flex-col gap-1 px-3">
      <div className="flex flex-1 gap-1">{children}</div>
      <span className="font-mono text-center text-xs text-muted">{label}</span>
    </div>
  );
}
