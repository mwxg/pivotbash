type RibbonTabProps = {
  label: string;
  active: boolean;
  onClick: () => void;
};

export function RibbonTab({ label, active, onClick }: RibbonTabProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className="shrink-0 cursor-pointer border-b-2 border-transparent px-4 py-1.5 text-sm font-medium hover:bg-nav-highlight focus-visible:outline-accent aria-pressed:border-accent"
    >
      {label}
    </button>
  );
}
