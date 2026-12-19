import type { LucideIcon } from "lucide-react";

type RibbonButtonProps = {
  icon: LucideIcon;
  label: string;
  showLabel?: boolean;
  shortcut?: string;
  large?: boolean;
  disabled?: boolean;
  onClick?: () => void;
};

export function RibbonButton({
  icon: Icon, label, showLabel = false, shortcut, large = false, disabled, onClick,
}: RibbonButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled || !onClick}
      onClick={onClick}
      className={`flex items-center px-2 text-sm enabled:cursor-pointer enabled:hover:bg-nav-highlight focus-visible:outline-accent disabled:text-muted ${
        large ? "min-w-16 flex-col justify-center gap-1" : "h-8 gap-2"
      }`}
    >
      <Icon size={large ? 30 : 16} aria-hidden />
      {showLabel && label}
    </button>
  );
}
