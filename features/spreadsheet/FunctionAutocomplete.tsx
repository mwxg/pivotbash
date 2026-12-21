import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { FunctionQuery } from "./editing/function-autocomplete";

type Props = {
  anchor: HTMLInputElement;
  matches: FunctionQuery["matches"];
  index: number;
  select: (index: number) => void;
  accept: (index: number) => void;
};

export function FunctionAutocomplete({ anchor, matches, index, select, accept }: Props) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = panel.current;
    if (!menu) return;
    function position() {
      if (!menu) return;
      const rect = anchor.getBoundingClientRect();
      const gap = 4;
      const left = Math.max(gap, Math.min(rect.left, window.innerWidth - menu.offsetWidth - gap));
      const below = window.innerHeight - rect.bottom;
      const above = below < menu.offsetHeight + gap && rect.top > below;
      const top = above ? rect.top - menu.offsetHeight - gap : rect.bottom + gap;
      menu.style.left = left + "px";
      menu.style.top = Math.max(gap, top) + "px";
    }
    position();
    const observer = new ResizeObserver(position);
    observer.observe(menu);
    observer.observe(anchor);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [anchor]);

  useLayoutEffect(() => {
    anchor.setAttribute("aria-autocomplete", "list");
    anchor.setAttribute("aria-controls", id);
    anchor.setAttribute("aria-activedescendant", `${id}-${index}`);
    return () => {
      anchor.removeAttribute("aria-autocomplete");
      anchor.removeAttribute("aria-controls");
      anchor.removeAttribute("aria-activedescendant");
    };
  }, [anchor, id, index]);

  return createPortal(
    <div
      ref={panel}
      className="fixed z-50 w-72 max-w-[calc(100vw-8px)] border border-panel-border bg-worksheet text-sm text-cell-text shadow-md"
      onMouseDown={event => event.preventDefault()}
    >
      <div id={id} role="listbox" aria-label="Functions" className="max-h-64 overflow-y-auto overscroll-contain">
        {matches.map(({ name }, i) => (
          <div
            key={name}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === index}
            className="flex h-8 items-center gap-2 px-3 font-mono aria-selected:bg-accent/15 aria-selected:text-accent"
            onMouseEnter={() => select(i)}
            onClick={() => accept(i)}
          >
            <span aria-hidden className="font-serif italic">ƒx</span>
            {name}
          </div>
        ))}
      </div>
      <div className="border-t border-divider bg-panel px-3 py-2 font-sans text-navigation">
        {matches[index].description}
      </div>
    </div>,
    document.body,
  );
}
