import { Link } from 'react-router';
import type { ThreadDetailDto } from '@jarvis/shared';
import { useTask } from '../../api/queries';
import { Icon } from '../../components/Icon';
import { repoBadgeStyle } from '../../components/repoBadge';
import { StageBadge } from '../../components/StageBadge';
import { HoldMark } from './TaskControls';
import { ThreadMenu } from './ThreadMenu';
import { useTaskPanel } from './useTaskPanel';
import styles from './ThreadHeader.module.css';

interface ThreadHeaderProps {
  thread: ThreadDetailDto;
  onStatus: () => void;
}

/** GR-8: repo badge / repo / title, the task chip, marks, console, task-panel toggle and the `⋯` menu. */
export function ThreadHeader({ thread, onStatus }: ThreadHeaderProps) {
  const [panelOpen, setPanelOpen] = useTaskPanel();
  const task = useTask(thread.taskId ?? undefined);
  const sessionId = consoleSession(task.data);

  return (
    <header className={styles.header}>
      <div className={styles.crumbs}>
        {thread.repo ? (
          <>
            <span className={styles.badge} style={repoBadgeStyle(thread.repo)} aria-hidden="true">
              {thread.repo.split('/').pop()?.charAt(0).toUpperCase()}
            </span>
            <span className={styles.repo} title={thread.repo}>
              {thread.repo}
            </span>
            <span className={styles.slash} aria-hidden="true">
              /
            </span>
          </>
        ) : null}
        <h1 className={styles.title} title={thread.title}>
          {thread.title}
        </h1>
      </div>
      <div className={styles.marks}>
        {thread.taskId ? (
          <Link className={styles.chip} to={`/tasks/${encodeURIComponent(thread.taskId)}`}>
            {thread.taskId} →
          </Link>
        ) : null}
        {thread.prNumber !== null && thread.prUrl ? (
          <a className={styles.chip} href={thread.prUrl} target="_blank" rel="noreferrer">
            PR #{thread.prNumber} ↗
          </a>
        ) : null}
        {thread.stage ? <StageBadge stage={thread.stage} working={thread.working} /> : null}
        <HoldMark thread={thread} />
        {thread.archived ? <span className={styles.archived}>Archived</span> : null}
      </div>
      <div className={styles.actions}>
        {thread.taskId !== null ? (
          sessionId !== null ? (
            <Link
              className={styles.iconButton}
              to={`/sessions/${encodeURIComponent(sessionId)}`}
              aria-label="Open console"
              title="Open console"
            >
              <Icon name="terminal" />
            </Link>
          ) : (
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Open console"
              title="No session yet"
              disabled
            >
              <Icon name="terminal" />
            </button>
          )
        ) : null}
        {thread.taskId !== null ? (
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Task panel"
            title={panelOpen ? 'Hide task panel' : 'Show task panel'}
            aria-expanded={panelOpen}
            aria-controls="task-panel-slot"
            onClick={() => setPanelOpen(!panelOpen)}
          >
            <Icon name="panelRight" />
          </button>
        ) : null}
        <ThreadMenu thread={thread} onStatus={onStatus} />
      </div>
    </header>
  );
}

/** The task's current worker session, else the session of its latest run. */
function consoleSession(
  task:
    | { workerSessionId: string | null; runs: { sessionId: string; startedAt: string }[] }
    | undefined,
): string | null {
  if (!task) return null;
  if (task.workerSessionId) return task.workerSessionId;
  const latest = [...task.runs].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  return latest?.sessionId ?? null;
}
