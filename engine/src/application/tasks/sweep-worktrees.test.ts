import type { TaskStage } from '@jarvis/shared';
import { describe, expect, it } from 'vitest';
import { finishRun, startRun } from '../../domain/index.js';
import type { WorktreeInspection } from '../ports/worktree-manager.js';
import { buildTestApp, type TestApp } from '../testing/build-test-app.js';
import { WORKTREE_RETENTION_DAYS } from './sweep-worktrees.js';

const DAY_MS = 24 * 3600_000;

/** A task that reached `stage` `daysAgo` days ago. */
async function ended(
  app: TestApp,
  stage: TaskStage,
  daysAgo: number,
  options: {
    pr?: { number: number; url: string };
    targetRepo?: { owner: string; name: string };
  } = {},
): Promise<string> {
  const { task } = await app.seed.task({ targetRepo: options.targetRepo ?? null });
  const updatedAt = new Date(Date.parse(app.clock.now()) - daysAgo * DAY_MS).toISOString();
  await app.uow.run((tx) => tx.tasks.save({ ...task, stage, updatedAt, pr: options.pr ?? null }));
  return task.id;
}

const clean = (
  overrides: Partial<WorktreeInspection & { kind: 'git' }> = {},
): WorktreeInspection => ({
  kind: 'git',
  path: '/jarvis/worktrees/T-1',
  head: 'abc123',
  changes: [],
  onRemoteBranch: true,
  remoteError: null,
  ...overrides,
});

const pr = (number: number) => ({ number, url: `https://github.com/acme/app/pull/${number}` });

const snapshot = (state: 'open' | 'merged', headSha: string) => ({
  state,
  headSha,
  checks: [],
  reviews: [],
  comments: [],
});

const warnings = (app: TestApp) =>
  app.logger.entries.filter((entry) => entry.message === 'kept the worktree of an ended task');

describe('SweepWorktrees (T-40)', () => {
  it('removes a clean, pushed worktree of a Done or Cancelled task over 7 days old (AC4)', async () => {
    const app = buildTestApp();
    const done = await ended(app, 'Done', 8);
    const cancelled = await ended(app, 'Cancelled', 30);
    app.worktrees.inspections.set(done, clean());
    app.worktrees.inspections.set(cancelled, clean());

    expect(await app.sweepWorktrees.execute()).toEqual({ removed: 2 });

    expect(app.worktrees.removed).toEqual([done, cancelled]);
    expect(app.logger.infos.map((line) => line.context['taskId'])).toEqual([done, cancelled]);
  });

  it('leaves a task that ended 7 days ago or less (AC5)', async () => {
    const app = buildTestApp();
    const id = await ended(app, 'Done', WORKTREE_RETENTION_DAYS);
    app.worktrees.inspections.set(id, clean());

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([]);
  });

  it('never removes the worktree of a Failed or unfinished task (AC6)', async () => {
    const app = buildTestApp();
    const failed = await ended(app, 'Failed', 60);
    const open = await ended(app, 'PR Open', 60);
    app.worktrees.inspections.set(failed, clean());
    app.worktrees.inspections.set(open, clean());

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([]);
  });

  it('keeps and logs a worktree with uncommitted changes (AC7)', async () => {
    const app = buildTestApp();
    const id = await ended(app, 'Done', 8);
    app.worktrees.inspections.set(id, clean({ changes: ['src/a.ts'] }));

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([]);
    expect(warnings(app)).toEqual([
      expect.objectContaining({
        level: 'warn',
        context: {
          taskId: id,
          path: '/jarvis/worktrees/T-1',
          reason: 'uncommitted changes: src/a.ts',
        },
      }),
    ]);
  });

  it('keeps a commit on no remote branch, unless it is the head of the merged pull request (AC8)', async () => {
    const app = buildTestApp();
    const noPr = await ended(app, 'Done', 8);
    const merged = await ended(app, 'Done', 8, { pr: pr(5) });
    const otherHead = await ended(app, 'Done', 8, { pr: pr(6) });
    const open = await ended(app, 'Cancelled', 8, { pr: pr(7) });
    for (const id of [noPr, merged, otherHead, open]) {
      app.worktrees.inspections.set(id, clean({ onRemoteBranch: false }));
    }
    app.codeHost.set(5, snapshot('merged', 'abc123'));
    app.codeHost.set(6, snapshot('merged', 'def456'));
    app.codeHost.set(7, snapshot('open', 'abc123'));

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([merged]);
    expect(warnings(app).map((entry) => entry.context['taskId'])).toEqual([noPr, otherHead, open]);
    expect(warnings(app)[0]?.context['reason']).toBe(
      'commit abc123 is on no remote branch and no merged pull request',
    );
  });

  it('asks the code host about a target repo task in that repo', async () => {
    const app = buildTestApp();
    const repo = { owner: 'owner', name: 'target' };
    const id = await ended(app, 'Done', 8, { pr: pr(5), targetRepo: repo });
    app.worktrees.inspections.set(id, clean({ onRemoteBranch: false }));
    app.codeHost.setFor(repo, 5, snapshot('merged', 'abc123'));

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([id]);
  });

  it('keeps and logs when the remote or the code host cannot be asked (AC9)', async () => {
    const app = buildTestApp();
    const unfetched = await ended(app, 'Done', 8);
    const hostDown = await ended(app, 'Done', 8, { pr: pr(5) });
    app.worktrees.inspections.set(
      unfetched,
      clean({ onRemoteBranch: false, remoteError: 'timeout' }),
    );
    app.worktrees.inspections.set(hostDown, clean({ onRemoteBranch: false }));
    app.codeHost.set(5, new Error('502'));

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([]);
    expect(warnings(app).map((entry) => entry.context)).toEqual([
      {
        taskId: unfetched,
        path: '/jarvis/worktrees/T-1',
        reason: 'the remote could not be fetched: timeout',
      },
      {
        taskId: hostDown,
        path: '/jarvis/worktrees/T-1',
        reason: 'the code host could not be asked: 502',
      },
    ]);
  });

  it('removes an empty research directory and keeps one with files (AC10)', async () => {
    const app = buildTestApp();
    const empty = await ended(app, 'Done', 8);
    const full = await ended(app, 'Done', 8);
    app.worktrees.inspections.set(empty, { kind: 'dir', path: '/w/empty', entries: [] });
    app.worktrees.inspections.set(full, { kind: 'dir', path: '/w/full', entries: ['notes.md'] });

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([empty]);
    expect(warnings(app).map((entry) => entry.context['reason'])).toEqual([
      'holds files: notes.md',
    ]);
  });

  it('skips a task with no worktree, and goes on after one fails (AC12)', async () => {
    const app = buildTestApp();
    await ended(app, 'Done', 8);
    const broken = await ended(app, 'Done', 8);
    const fine = await ended(app, 'Done', 8);
    app.worktrees.inspections.set(broken, new Error('git exploded'));
    app.worktrees.inspections.set(fine, clean());

    expect(await app.sweepWorktrees.execute()).toEqual({ removed: 1 });

    expect(app.worktrees.removed).toEqual([fine]);
    expect(warnings(app).map((entry) => entry.context['taskId'])).toEqual([broken]);
  });

  it('keeps the worktree of a Done research task that ran a follow-up within 7 days or runs now', async () => {
    const app = buildTestApp();
    const running = await ended(app, 'Done', 30);
    const recent = await ended(app, 'Done', 30);
    const quiet = await ended(app, 'Done', 30);
    const at = (daysAgo: number) =>
      new Date(Date.parse(app.clock.now()) - daysAgo * DAY_MS).toISOString();
    const run = (id: string, taskId: string, startedDaysAgo: number) =>
      startRun({
        id,
        sessionId: `s-${id}`,
        role: 'worker',
        threadId: app.task(taskId).threadId,
        taskId,
        at: at(startedDaysAgo),
      });
    await app.uow.run(async (tx) => {
      await tx.runs.save(run('r-1', running, 9));
      await tx.runs.save(finishRun(run('r-2', recent, 3), { type: 'stopped' }, at(2)));
      await tx.runs.save(finishRun(run('r-3', quiet, 12), { type: 'stopped' }, at(10)));
    });
    for (const id of [running, recent, quiet])
      app.worktrees.inspections.set(id, { kind: 'dir', path: `/w/${id}`, entries: [] });

    await app.sweepWorktrees.execute();

    expect(app.worktrees.removed).toEqual([quiet]);
  });
});
