import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  SIDEBAR_WIDTH_DEFAULT,
  SIDEBAR_WIDTH_MAX,
  SIDEBAR_WIDTH_MIN,
  SIDEBAR_WIDTH_STEP,
  clampSidebarWidth,
} from './sidebarWidth';
import styles from './SidebarResizer.module.css';

interface SidebarResizerProps {
  /** The committed width. */
  width: number;
  /** A collapsed sidebar has a fixed rail width. */
  disabled: boolean;
  /** Called while dragging: apply the width without re-rendering the app. */
  onPreview: (width: number) => void;
  /** Called when the owner is done: keep and store the width. */
  onCommit: (width: number) => void;
}

/**
 * GR-20: a vertical splitter on the sidebar's right edge. Drag with the pointer (captured, so the drag
 * survives leaving the handle), arrow keys move by 16 px, Home and End jump to the limits, a double
 * click restores the default. Below 720 px the sidebar is stacked and the handle is hidden by CSS.
 */
export function SidebarResizer({ width, disabled, onPreview, onCommit }: SidebarResizerProps) {
  const [drag, setDrag] = useState<{ startX: number; startWidth: number; live: number } | null>(
    null,
  );
  const now = drag?.live ?? width;

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDrag({ startX: event.clientX, startWidth: width, live: width });
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const next = clampSidebarWidth(drag.startWidth + (event.clientX - drag.startX));
    if (next === drag.live) return;
    setDrag({ ...drag, live: next });
    onPreview(next);
  };

  const finish = (commit: boolean) => {
    if (!drag) return;
    const final = commit ? drag.live : drag.startWidth;
    setDrag(null);
    onPreview(final);
    if (commit) onCommit(final);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = width + SIDEBAR_WIDTH_STEP;
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = width - SIDEBAR_WIDTH_STEP;
        break;
      case 'Home':
        next = SIDEBAR_WIDTH_MIN;
        break;
      case 'End':
        next = SIDEBAR_WIDTH_MAX;
        break;
    }
    if (next === null) return;
    event.preventDefault();
    onCommit(clampSidebarWidth(next));
  };

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize sidebar"
      aria-valuenow={now}
      aria-valuemin={SIDEBAR_WIDTH_MIN}
      aria-valuemax={SIDEBAR_WIDTH_MAX}
      aria-disabled={disabled || undefined}
      tabIndex={disabled ? -1 : 0}
      title={disabled ? undefined : 'Drag to resize, double-click to reset'}
      className={styles.handle}
      data-dragging={drag ? '' : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={() => finish(true)}
      onPointerCancel={() => finish(false)}
      onKeyDown={onKeyDown}
      onDoubleClick={() => {
        if (!disabled) onCommit(SIDEBAR_WIDTH_DEFAULT);
      }}
    />
  );
}
