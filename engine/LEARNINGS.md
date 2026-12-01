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

### 2026-12-01 — a run's resolved model id is already stored, in the keys of `runs.model_usage`

`runs.model_usage` is a jsonb object, and its keys are the resolved ids (e.g. `claude-sonnet-5-5`). They
come from the CLI's `result.modelUsage`, and the usage report's "by model" group reads them.
- To show model versions, read those keys: `RunRepository.recentModelIds`, then `GetModels`, then
  `GET /api/models`.
- An alias maps to an id by its family word, and the latest run wins.
- Don't parse the stream-json `init` event or hard-code versions.

## Tool & Library Notes

## Recurring Errors & Fixes

## Session Notes

## Open Questions
