type Rect = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

// Clip the anchor to the worksheet, but let the portal use the whole window.
export function autocompletePosition(
  anchor: Rect,
  viewport: { width: number; height: number },
  menu: { width: number; height: number },
  worksheet?: Rect,
) {
  const gap = 4;
  const left = Math.max(0, worksheet?.left ?? 0, anchor.left);
  const right = Math.min(viewport.width, worksheet?.right ?? viewport.width, anchor.right);
  const top = Math.max(0, worksheet?.top ?? 0, anchor.top);
  const bottom = Math.min(viewport.height, worksheet?.bottom ?? viewport.height, anchor.bottom);
  if (left >= right || top >= bottom) return null;

  const below = viewport.height - bottom - 2 * gap;
  const above = top - 2 * gap;
  const flip = below < menu.height && above > below;
  const maxHeight = flip ? above : below;
  if (maxHeight <= 0) return null;
  return {
    left: Math.max(gap, Math.min(left, viewport.width - menu.width - gap)),
    top: flip ? top - gap - Math.min(maxHeight, menu.height) : bottom + gap,
    maxHeight,
  };
}
