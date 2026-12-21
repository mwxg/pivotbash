import { useLayoutEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import type { WorksheetController } from "./useWorksheet";
import { getCellButton } from "./WorksheetRow";
import { mousePointAnchor } from "./editing/point";

function scrollStep(distance: number) {
  return Math.sign(distance) * Math.min(24, 4 + Math.abs(distance) / 4);
}

export function useMouseSelection({ state, actions }: WorksheetController) {
  const drag = useRef<{ pointing: boolean; stop: () => void } | null>(null);
  const pointAt = useRef(actions.pointAt);
  useLayoutEffect(() => {
    // Window listeners outlive the render that started the drag. Use the latest reference span.
    pointAt.current = actions.pointAt;
    if (drag.current?.pointing && state.edit?.mode !== "point") drag.current.stop();
  }, [actions.pointAt, state.edit?.mode]);
  useLayoutEffect(() => () => drag.current?.stop(), []);

  return function handleSelection(event: ReactMouseEvent<HTMLTableElement>) {
    // mouse selection starts on press 
    // only handle clicks from keyboard or assistive activation
    if (event.type === "click" && event.detail !== 0) return;
    if (event.button !== 0) return;
    const button = event.target;
    if (!(button instanceof HTMLButtonElement)) return;
    const cell = getCellButton(button);
    const axis = button.dataset.header;
    const table = event.currentTarget;
    const viewport = table.parentElement;
    const corner = table.tHead?.rows[0]?.cells[0];
    if (!viewport || !corner || (!cell && !axis)) return;

    event.preventDefault();
    drag.current?.stop();
    // Point before focusing the button, since blurring either editor commits its draft.
    const referenceAnchor = cell && event.type === "mousedown" &&
      !event.ctrlKey && !event.metaKey && !event.altKey
      ? mousePointAnchor(state.edit, cell.position, event.shiftKey)
      : null;
    const pointing = !!(cell && referenceAnchor && actions.pointAt(referenceAnchor, cell.position, !event.shiftKey));

    if (axis === "all") {
      if (state.edit) actions.finishEdit(true, true);
      else actions.focusWorksheet();
      actions.selectAll();
      return;
    }

    const index = Number(button.dataset.index);
    const start = cell?.position ?? (axis === "row"
      ? { rowIndex: index, columnIndex: 0 }
      : { rowIndex: 0, columnIndex: index });
    const anchor = pointing && referenceAnchor ? referenceAnchor : event.shiftKey ? state.activeCell : start;
    let extent = start;

    function selectExtent() {
      if (pointing) {
        if (!pointAt.current(anchor, extent)) stop();
      } else if (axis === "row") actions.selectRow(anchor.rowIndex, extent.rowIndex, anchor);
      else if (axis === "column") actions.selectColumn(anchor.columnIndex, extent.columnIndex, anchor);
      else actions.selectArea(anchor, extent);
    }

    if (axis) {
      if (state.edit) actions.finishEdit(true, true);
      else {
        // focus the anchor without scrolling back to column A or row 1
        table.tBodies[0].rows[anchor.rowIndex].cells[anchor.columnIndex + 1]
          .querySelector("button")?.focus({ preventScroll: true });
      }
      selectExtent();
    } else if (!pointing && event.shiftKey) {
      if (state.edit) actions.finishEdit(true, true);
      else actions.focusWorksheet();
      actions.selectArea(anchor, extent);
    } else if (!pointing) {
      button.focus();
      actions.selectCell(anchor.rowIndex, anchor.columnIndex);
    }
    if (event.type === "click") return;

    let x = event.clientX;
    let y = event.clientY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const bounds = viewport.getBoundingClientRect();
      const header = corner.getBoundingClientRect();
      const right = bounds.left + viewport.clientWidth;
      const bottom = bounds.top + viewport.clientHeight;
      // keep hit testing inside the visible cells excluding sticky headers
      const dx = x < header.right ? x - header.right : Math.max(0, x - right);
      const dy = y < header.bottom ? y - header.bottom : Math.max(0, y - bottom);
      const { scrollLeft, scrollTop } = viewport;
      if (axis !== "row" && dx) viewport.scrollLeft += scrollStep(dx);
      if (axis !== "column" && dy) viewport.scrollTop += scrollStep(dy);
      if (viewport.scrollLeft !== scrollLeft || viewport.scrollTop !== scrollTop) {
        frame = requestAnimationFrame(update);
      }

      const grid = table.getBoundingClientRect();
      const hitX = Math.max(header.right + 1, Math.min(x, right - 2, grid.right - 2));
      const hitY = Math.max(header.bottom + 1, Math.min(y, bottom - 2, grid.bottom - 2));
      // project the pointer onto the original header strip even if it moves into the grid
      if (axis) {
        const hit = document.elementFromPoint(
          axis === "row" ? (header.left + header.right) / 2 : hitX,
          axis === "column" ? (header.top + header.bottom) / 2 : hitY,
        );
        const headerCell = hit?.closest("th");
        if (!headerCell || !table.contains(headerCell)) return;
        const next = headerCell.querySelector("button");
        if (next?.dataset.header !== axis) return;
        const key = axis === "row" ? "rowIndex" : "columnIndex";
        const nextIndex = Number(next.dataset.index);
        if (extent[key] === nextIndex) return;
        extent = { ...extent, [key]: nextIndex };
        selectExtent();
        return;
      }
      const target = document.elementFromPoint(hitX, hitY);
      const td = target?.closest("td");
      if (!td || !table.contains(td)) return;
      const button = td.querySelector("button");
      // The edited cell has an input instead of a button but can still end a range.
      const next = button ? getCellButton(button)?.position :
        pointing && td.querySelector("input") ? state.edit : null;
      if (!next) return;
      const { rowIndex, columnIndex } = next;
      if (rowIndex === extent.rowIndex && columnIndex === extent.columnIndex) return;
      extent = { rowIndex, columnIndex };
      selectExtent();
    };

    function move(event: MouseEvent) {
      if (!(event.buttons & 1)) return stop();
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(update);
    }

    function release(event: MouseEvent) {
      if (event.button !== 0) return;
      // A fast drag can finish before the next animation frame.
      if (frame || event.clientX !== x || event.clientY !== y) {
        cancelAnimationFrame(frame);
        x = event.clientX;
        y = event.clientY;
        update();
      }
      stop();
    }

    function stop() {
      cancelAnimationFrame(frame);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", release);
      window.removeEventListener("blur", stop);
      drag.current = null;
    }

    drag.current = { pointing, stop };
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", release);
    window.addEventListener("blur", stop);
  };
}
