# engine: engineering learnings

**While working:** this file is append only. Read it before writing. If the lesson is already here,
extend that entry instead of adding a second copy. If an entry turns out wrong, add a new entry that
corrects it rather than editing history. Write entries with the `engineering-insights` skill.

**During a scheduled review** (quarterly, or when this file stops being useful):
- merge duplicates;
- delete entries about code that no longer exists;
- resolve contradictions explicitly.

## What Works

### 2026-12-01 — run `test:int` locally for one file

Docker Desktop must be signed in, and `jarvis-postgres-1` must be up. Then run:

```
set -a; . ~/.jarvis/.env; set +a
corepack pnpm exec vitest run --project int src/infrastructure/db/repositories.contract.int.test.ts
```

Run this from `engine/`. The int project needs `DATABASE_URL_TEST` from `~/.jarvis/.env`. One file runs
in about 1–2 s, so there is no reason to leave a repository change's contract test "for CI".

## What Doesn't Work

### 2026-12-01 — local runs of tasks that target another repo

When a task's `targetRepo` (e.g. `burnjohn/quick-blog`) differs from the local `repo.path` and
clone-on-demand is off, every start fails with `GitWorktreeManager: task targets "…" but clone-on-demand
is not configured`. Run local smoke tests against the default repo (`~/projects/jarvis-sandbox`) instead.

## Codebase Patterns

### 2026-12-06 — the spec page (`explain.html`) is not an artifact, and the card flag is a timestamp comparison

ADR-0032. The worker writes `<artifactsDir>/explain.html`; it is deliberately not in `ArtifactNameSchema`, so
`ArtifactStore.readExplain` / `GetExplain` / `GET /api/tasks/:id/explain` handle it and the artifact routes
never list it.
- The route sends `EXPLAIN_CSP` (`explain-page.ts`): `sandbox allow-scripts` without `allow-same-origin`,
  `default-src 'none'`. Test with a real browser: a `fetch` from the page is refused by the policy.
- `SubmitSpec.explainIsCurrent` sets `explain: true` on the decision card only when the page's mtime is not
  older than `spec.md` and `plan.md`. A worker that edits the spec after drawing the page makes the card fall
  back to the Markdown files; the prompt says to draw the page last.
- The skill's renderer writes `fonts.googleapis.com` links; `prepareExplainPage` removes them (the policy would
  block them anyway). The `xmlns` of inline SVG is a namespace, not a request.
- The renderer (`agent/skills/visual-explainer/plan/render.mjs`) is plain Node with no browser, so it runs in a
  worker run. It checks cited files against `--root`, so a page that cites a path that does not exist is
  refused with a `✗` and nothing is written.
- The fake worker for e2e (`engine/test/fake-claude/e2e.worker.context.json`) writes a fixture `explain.html`.

### 2026-12-03 — deleting a thread: FK order, and the journals' triggers need a transaction-local opt-in

`ThreadRepository.deleteWithContents` removes children first because no FK has `on delete`: run events,
permission requests, runs, sessions, watches, task events, messages, tasks, then the thread. `runs.session_id`
points at `sessions`, and `permission_requests.run_id` at `runs`, so sessions go after runs.
- `task_events` and `run_events` have `BEFORE UPDATE OR DELETE` triggers (ADR-0008). Migration 0011 lets a
  DELETE through only when `current_setting('jarvis.purge_journals', true) = 'on'`; the repository sets it with
  `set_config(..., true)`, which is transaction-local. UPDATE is still refused, and the append-only int test holds.
  Outside a transaction (autocommit) that flag dies after its own `select`, and the next DELETE hits the trigger:
  the in-memory fakes passed, only the Postgres contract test caught it. So `deleteWithContents` opens its own
  `db.transaction(...)`, which becomes a savepoint when the caller already has one.
- `architecture.test.ts` bans `delete(taskEvents)`; `infrastructure/db/thread-repository.ts` is its only exemption.
- A new table with a FK to threads, tasks, runs or sessions must be added to `deleteWithContents`, to the
  in-memory fake in `in-memory-repositories.ts`, and to the contract test, or deleting a thread fails on the FK.
- Artifact folders are removed after the commit (`ArtifactStore.remove`), best-effort: a failure is logged only.

### 2026-12-01 — a run's resolved model id is already stored, in the keys of `runs.model_usage`

`runs.model_usage` is a jsonb object, and its keys are the resolved ids (e.g. `claude-sonnet-5-5`). They
come from the CLI's `result.modelUsage`, and the usage report's "by model" group reads them.
- To show model versions, read those keys: `RunRepository.recentModelIds`, then `GetModels`, then
  `GET /api/models`.
- An alias maps to an id by its family word, and the latest run wins.
- Don't parse the stream-json `init` event or hard-code versions.

## Tool & Library Notes

## Recurring Errors & Fixes

### 2026-12-04 — a fractional token count in a DTO hides the whole page

`CACHE_READ_BUDGET_WEIGHT` makes the daily spend a fractional sum (cache reads count 0.1), while
`UsageDto.todayTokens` is `z.number().int()`. The engine sent `1177221.9`, so the web's Zod parse rejected
all of `/overview` and `/config`. Overview and Config showed "The engine sent an unexpected response", and the
sidebar limit meters disappeared. Anything weighted must be rounded where it becomes a DTO (`usageOf` does
`Math.round`). The engine does not validate its own responses, so only the client notices.

### 2026-12-01 — a start failure that retries forever and strands the owner's queued message

Symptom: the same `Could not start the run: …` system line piles up in a thread, and an owner message to
the task's worker stays `queued`.
- Cause: `RunScheduler.attempt` drops a task from the queue when its start throws and leaves it in its
  stage. Every later trigger (owner message via `deliverToWorker`, answer, engine restart via
  `ResumeAfterRestart`, `Retry`) starts it again and fails the same way, posting a line each time. The
  message was addressed to the worker (`taskId` set), which never started, so nothing took it.
- Rule: an adapter throws `NonRetryableStartError(message, fix)` (`application/errors.ts`) for a failure
  a retry cannot change: clone-on-demand not configured, repo not allowed, clone failed. They are
  classified in `GitWorktreeManager.resolveSourceRepo`. Any other error is transient.
- On `NonRetryableStartError`, `RunScheduler.failTaskStart` moves the task to `Failed` (cause
  `start_failed`), posts one message with the fix, and sets queued worker messages to `taskId = null`
  so a dispatcher turn takes them. `Failed` fits because `Blocked` only exits through a question card,
  while `Retry` leaves `Failed`.
- A transient error is posted once per distinct text per task (`startErrorSaid`).
- New adapter failures that a retry can't fix must throw `NonRetryableStartError`, not a plain `Error`.

## Session Notes

## Open Questions
