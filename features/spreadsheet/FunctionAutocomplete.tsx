import { useId, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { autocompletePosition } from "./editing/autocomplete-position";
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
  const list = useRef<HTMLDivElement>(null);
  const description = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const menu = panel.current;
    const options = list.current;
    const footer = description.current;
    if (!menu || !options || !footer) return;
    const table = anchor.closest("table");
    const viewport = table?.parentElement;
    const corner = table?.tHead?.rows[0]?.cells[0];
    const position = () => {
      const header = corner?.getBoundingClientRect();
      const bounds = viewport?.getBoundingClientRect();
      const sheet = viewport && header && bounds ? {
        left: header.right, top: header.bottom,
        right: bounds.left + viewport.clientWidth, bottom: bounds.top + viewport.clientHeight,
      } : undefined;
      const rowHeight = options.children[0].getBoundingClientRect().height;
      const border = menu.offsetHeight - menu.clientHeight;
      const placement = autocompletePosition(anchor.getBoundingClientRect(), {
        width: document.documentElement.clientWidth, height: window.innerHeight,
      }, {
        width: menu.offsetWidth,
        height: Math.min(matches.length, 8) * rowHeight + footer.scrollHeight + border,
      }, sheet);
      menu.style.visibility = placement ? "visible" : "hidden";
      anchor.setAttribute("aria-expanded", String(!!placement));
      if (!placement) {
        anchor.removeAttribute("aria-activedescendant");
        return;
      }
      anchor.setAttribute("aria-activedescendant", `${id}-${index}`);
      menu.style.left = placement.left + "px";
      menu.style.top = placement.top + "px";
      menu.style.maxHeight = placement.maxHeight + "px";
      // Keep the description measurable when only the options fit.
      footer.style.maxHeight = placement.maxHeight < footer.scrollHeight + rowHeight + border ? "0px" : "";
    };
    anchor.setAttribute("role", "combobox");
    anchor.setAttribute("aria-autocomplete", "list");
    anchor.setAttribute("aria-controls", id);
    position();
    const selected = options.children[index] as HTMLElement;
    if (selected.offsetTop < options.scrollTop) options.scrollTop = selected.offsetTop;
    else if (selected.offsetTop + selected.offsetHeight > options.scrollTop + options.clientHeight) {
      options.scrollTop = selected.offsetTop + selected.offsetHeight - options.clientHeight;
    }
    const observer = new ResizeObserver(position);
    observer.observe(menu);
    observer.observe(anchor);
    if (viewport) observer.observe(viewport);
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
      anchor.removeAttribute("role");
      anchor.removeAttribute("aria-expanded");
      anchor.removeAttribute("aria-autocomplete");
      anchor.removeAttribute("aria-controls");
      anchor.removeAttribute("aria-activedescendant");
    };
  }, [anchor, id, index, matches]);

  return createPortal(
    <div
      ref={panel}
      className="fixed z-50 flex w-72 max-w-[calc(100vw-8px)] flex-col border border-panel-border bg-worksheet text-sm text-cell-text shadow-md"
      onMouseDown={event => event.preventDefault()}
    >
      <div ref={list} id={id} role="listbox" aria-label="Functions" className="relative max-h-64 overflow-y-auto overscroll-contain">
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
      <div ref={description} className="shrink-0 overflow-hidden">
        <div className="border-t border-divider bg-panel px-3 py-2 font-sans text-navigation">
          {matches[index].description}
        </div>
      </div>
    </div>,
    document.body,
  );
}
