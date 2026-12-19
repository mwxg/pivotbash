import { X } from "lucide-react";

type OverlayCardProps = {
  header: string;
  lines: readonly string[];
  onClose: () => void;
  closeLabel?: string;
};

export function OverlayCard({ header, lines, onClose, closeLabel = "Close" }: OverlayCardProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
      <section className="pointer-events-auto relative rounded-lg border border-panel-border bg-panel px-8 py-12 text-center shadow-lg motion-safe:animate-overlay-card">
        <button
          type="button"
          aria-label={closeLabel}
          onClick={onClose}
          className="absolute top-2 right-2 cursor-pointer rounded-md p-2 text-muted hover:bg-button-secondary-hover"
        >
          <X size={20} aria-hidden="true" />
        </button>
        <div role="status">
          <h2 className="text-2xl font-semibold text-accent">{header}</h2>
          <div className="mt-3 space-y-1 font-mono text-muted">
            {lines.map((line, index) => <p key={index}>{line}</p>)}
          </div>
        </div>
      </section>
    </div>
  );
}
