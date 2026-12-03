import { useEffect } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { ApiError, useTask } from '../../api/queries';
import { EmptyState } from '../../components/EmptyState';
import { ErrorBlock } from '../../components/ErrorBlock';
import { Loading } from '../../components/Loading';
import { ArtifactTabs } from './ArtifactTabs';
import { Block } from './Block';
import { JournalList } from './JournalList';
import { PullRequestBlock } from './PullRequestBlock';
import { formatTokenCount, formatUsd, totalTokens } from './format';
import { AgentTotalsTable, RunsTable } from './RunsTable';
import { TaskHeader } from './TaskHeader';
import { SectionNav, type NavSection } from './SectionNav';
import { Timeline } from './Timeline';
import styles from './TaskDetailPage.module.css';

export function TaskDetailPage() {
  const { taskId } = useParams();
  const { data: task, error, isPending, refetch } = useTask(taskId);
  const { hash } = useLocation();
  const loaded = task !== undefined;
  // "View all" in the task panel links to `#task-runs`: scroll there once the task has rendered.
  useEffect(() => {
    if (!loaded || hash === '') return;
    document
      .getElementById(decodeURIComponent(hash.slice(1)))
      ?.scrollIntoView?.({ block: 'start' });
  }, [loaded, hash]);

  if (isPending) return <Loading label="Loading task…" />;
  if (error instanceof ApiError && error.status === 404) {
    return (
      <div className={styles.page}>
        <EmptyState
          title="Task not found"
          description={`There is no task ${taskId ?? ''}.`}
          action={<Link to="/tasks">Back to Tasks</Link>}
        />
      </div>
    );
  }
  if (error) {
    return (
      <div className={styles.page}>
        <ErrorBlock error={error} title="Could not load the task" onRetry={() => void refetch()} />
      </div>
    );
  }

  const now = new Date();
  const runTokens = task.runs.reduce((sum, run) => sum + totalTokens(run.usage), 0);
  const runCost = task.runs.reduce((sum, run) => sum + run.costUsd, 0);
  const research = task.kind === 'research';
  const sections: NavSection[] = [
    { id: 'task-artifacts', label: research ? 'Report & artifacts' : 'Spec & artifacts' },
    ...(research ? [] : [{ id: 'task-pr', label: 'PR · CI · Review' }]),
    ...(task.runs.length > 0
      ? [
          {
            id: 'task-runs',
            label: 'Runs & tokens',
            hint: `${formatTokenCount(runTokens)} tokens`,
          },
        ]
      : []),
    ...(task.journal.length > 0 ? [{ id: 'task-journal', label: 'Journal' }] : []),
  ];
  return (
    <div className={styles.page}>
      <nav aria-label="Breadcrumb" className={styles.back}>
        <Link to="/tasks">← Tasks</Link>
      </nav>
      <TaskHeader task={task} now={now} />
      <SectionNav sections={sections} />
      <Block title="Stage timeline">
        <Timeline stages={task.stages} now={now} kind={task.kind} />
      </Block>
      <Block id="task-artifacts" title="Artifacts">
        <ArtifactTabs taskId={task.id} artifacts={task.artifacts} kind={task.kind} />
      </Block>
      {research ? null : (
        <Block id="task-pr" title="PR · CI · Review">
          <PullRequestBlock task={task} />
        </Block>
      )}
      <Block
        id="task-runs"
        title="Runs"
        bare
        aside={
          task.runs.length > 0 ? (
            <span className={styles.total}>
              {formatTokenCount(runTokens)} tokens · notional {formatUsd(runCost)}
            </span>
          ) : null
        }
      >
        <AgentTotalsTable runs={task.runs} now={now} />
        <RunsTable runs={task.runs} now={now} />
      </Block>
      <Block id="task-journal" title="Journal">
        <JournalList entries={task.journal} />
      </Block>
    </div>
  );
}
