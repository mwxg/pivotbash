import { useEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import type { WorksheetController } from "./useWorksheet";
import { getCellButton } from "./WorksheetRow";

function scrollStep(distance: number) {
  return Math.sign(distance) * Math.min(24, 4 + Math.abs(distance) / 4);
}

export function useMouseSelection({ state, actions }: WorksheetController) {
  const stopDrag = useRef<(() => void) | null>(null);
  useEffect(() => () => stopDrag.current?.(), []);

  return function handleMouseDown(event: ReactMouseEvent<HTMLTableElement>) {
    if (event.button !== 0) return;
    const cell = getCellButton(event.target);
    const table = event.currentTarget;
    const viewport = table.parentElement;
    const corner = table.tHead?.rows[0]?.cells[0];
    if (!cell || !viewport || !corner) return;

    event.preventDefault();
    stopDrag.current?.();
    const anchor = event.shiftKey ? state.activeCell : cell.position;
    let extent = cell.position;
    if (event.shiftKey) {
      if (state.edit) actions.finishEdit(true, true);
      else actions.focusWorksheet();
      actions.selectArea(anchor, extent);
    } else {
      cell.button.focus();
      actions.selectCell(anchor.rowIndex, anchor.columnIndex);
    }

    let x = event.clientX;
    let y = event.clientY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const bounds = viewport.getBoundingClientRect();
      const header = corner.getBoundingClientRect();
      const right = bounds.left + viewport.clientWidth;
      const bottom = bounds.top + viewport.clientHeight;
      // Keep hit testing inside the visible cells, excluding sticky headers.
      const dx = x < header.right ? x - header.right : Math.max(0, x - right);
      const dy = y < header.bottom ? y - header.bottom : Math.max(0, y - bottom);
      const { scrollLeft, scrollTop } = viewport;
      if (dx) viewport.scrollLeft += scrollStep(dx);
      if (dy) viewport.scrollTop += scrollStep(dy);
      if (viewport.scrollLeft !== scrollLeft || viewport.scrollTop !== scrollTop) {
        frame = requestAnimationFrame(update);
      }

      const grid = table.getBoundingClientRect();
      const target = document.elementFromPoint(
        Math.max(header.right + 1, Math.min(x, right - 2, grid.right - 2)),
        Math.max(header.bottom + 1, Math.min(y, bottom - 2, grid.bottom - 2)),
      );
      const td = target?.closest("td");
      if (!td || !table.contains(td)) return;
      const button = td.querySelector("button");
      const next = button && getCellButton(button);
      if (!next) return;
      const { rowIndex, columnIndex } = next.position;
      if (rowIndex === extent.rowIndex && columnIndex === extent.columnIndex) return;
      extent = next.position;
      actions.selectArea(anchor, extent);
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
      if (frame) {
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
      stopDrag.current = null;
    }

    stopDrag.current = stop;
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", release);
    window.addEventListener("blur", stop);
  };
}
