import { Outlet } from 'react-router';
import { Banners } from './Banners';
import { Sidebar } from './Sidebar';
import styles from './Shell.module.css';

/**
 * One framed window inside a page margin (GR-1): sidebar, main column and a slot for the task panel.
 * The aurora and dot grid are pseudo-elements on the window, so they add no DOM.
 */
export function Shell() {
  return (
    <div className={styles.page}>
      <div className={styles.window}>
        <Sidebar />
        <div className={styles.column}>
          <Banners />
          <main className={styles.main} tabIndex={0}>
            <Outlet />
          </main>
        </div>
        {/* Seam for the task panel (slice 5): empty it takes no space; below 1100 px it is an overlay. */}
        <aside id="task-panel-slot" className={styles.panelSlot} aria-label="Task panel" />
      </div>
    </div>
  );
}
