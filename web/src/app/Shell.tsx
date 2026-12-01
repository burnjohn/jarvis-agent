import { useCallback, useRef, useState, type CSSProperties } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Banners } from './Banners';
import { Sidebar } from './Sidebar';
import { readSidebarWidth, writeSidebarWidth } from './sidebarWidth';
import styles from './Shell.module.css';

/**
 * The app, edge to edge (GR-24): sidebar, main column and a slot for the task panel. The chat route's
 * column carries the soft chat background (GR-26, `data-chat`); other routes are plain. The sidebar width is a CSS
 * variable on the window grid (GR-20): a drag updates it directly, and React state only follows when
 * the drag ends, so the feed does not re-render on every pointer move.
 */
export function Shell() {
  const [sidebarWidth, setSidebarWidth] = useState(readSidebarWidth);
  const inChat = /^\/chat(\/|$)/.test(useLocation().pathname);
  const windowRef = useRef<HTMLDivElement>(null);

  const preview = useCallback((width: number) => {
    windowRef.current?.style.setProperty('--sidebar-width', `${width}px`);
  }, []);
  const commit = useCallback(
    (width: number) => {
      preview(width);
      setSidebarWidth(width);
      writeSidebarWidth(width);
    },
    [preview],
  );

  return (
    <div
      ref={windowRef}
      className={styles.window}
      style={{ '--sidebar-width': `${sidebarWidth}px` } as CSSProperties}
    >
      <Sidebar width={sidebarWidth} onWidthPreview={preview} onWidthCommit={commit} />
      <div className={styles.column} data-chat={inChat || undefined}>
        <Banners />
        <main className={styles.main} tabIndex={0}>
          <Outlet />
        </main>
      </div>
      {/* The task panel renders into this slot; empty it takes no space, below 1100 px it is an overlay. */}
      <aside id="task-panel-slot" className={styles.panelSlot} aria-label="Task panel" />
    </div>
  );
}
