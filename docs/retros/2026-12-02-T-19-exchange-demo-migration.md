# Retro: T-19 — migrate exchange-demo to the target architecture

Retro for **one task only**: T-19 on `burnjohn/exchange-demo`, the R1–R8 migration from
`docs/specs/2026-12-02-migration-to-target-architecture.md` in that repository. It ran on `jarvis-01`
on 2026-12-02/03 and ended in draft [PR #1](https://github.com/burnjohn/exchange-demo/pull/1).

Written by hand by the owner's Claude Code session, following `docs/specs/run-retrospective.md` (the
engine's retro run is not implemented yet). Sources: `/api/tasks/T-19` (runs, usage, journal, stages)
and `/api/runs/:id/events` (subagent and skill calls). Savings are shown as a share of **cost**, not
tokens as the spec says, because opus and sonnet are mixed in every run and their tokens do not
compare.

**8 worker runs · $30.79 · 2 h 06 min task to PR (113 min active worker time) · PR #1: 34 commits,
388 files, +11,175 / −8,848** (R1 was fast-forwarded to `main` by the owner mid-task, so the PR holds
R2–R8 and the fixes.)

## Runs

| Run | Stage | Time (UTC) | Min | Turns | Cost | Subagents / skills |
|---|---|---|---|---|---|---|
| R1 | Context | 22:18–22:19 | 0.7 | 10 | $0.57 | `sdd-flow`; asked the owner 3 scope questions |
| R2 | Context | 22:20–22:25 | 4.5 | 11 | $1.59 | `context-researcher` (docs R1–R8); opus also read 27 files itself; asked 8 defaults |
| R3 | Context | 22:25–22:28 | 3.1 | 11 | $0.94 | wrote spec, plan, tasks; Spec Review approved in 10 s |
| R4 | Implementing | 22:28–23:00 | 32.4 | 34 | $7.39 | `run-plan`; `implementer` L0 (67k/1.7 min), L1 (112k/8.0), L2 (173k/9.5), L3 (195k/10.5); self-stop "to stay within per-run budget" |
| R5 | Implementing | 23:03–23:24 | 20.8 | 15 | $5.24 | `implementer` L4 (149k/7.6), L5 (226k/11.8); self-stop |
| R6 | Implementing → Reviewing | 23:29–23:58 | 28.9 | 33 | $8.35 | `implementer` L6 (165k/12.3), T35 (67k/2.5); `reviewer` r1 (125k/4.3) FIX NEEDED, `implementer` L7 fixes (82k/2.5), `reviewer` r2 (59k), r3 (32k) PASS; 1 Bash permission card (27 s); self-stop |
| R7 | Reviewing (UI check) | 00:00–00:09 | 9.5 | 34 | $2.90 | `project-knowledge`; dev server refused (mysql), started ×2; `ui-tester` ×2 → 4 UI bugs fixed; `maxStartAttempts` exhausted |
| R8 | Reviewing → PR Open | 00:12–00:24 | 12.7 | 48 | $3.82 | dev server ×3; `ui-tester` ×3 → 1 more bug fixed; screenshots; `open_pr` |

By stage: Context $3.10 (10%), Implementing incl. review $20.98 (68%), UI check and PR $6.72 (22%).
By model: opus $15.71 (51%), sonnet $15.08 (49%).

## Went well

- **Checks held at every step.** `scripts/verify.sh --full` was green after every lane and the
  engine's official checks passed on the first of 3 attempts. The 38 existing golden snapshots stayed
  byte-identical (git sees `R100` renames); 8 new ones were added.
- **The independent gates paid for themselves.** The `reviewer` found 2 Musts in round 1, one of them
  a data leak (manager fields shown to buyer/seller); rounds 2–3 looked only at the fix diff (59k and
  32k tokens vs 125k). The `ui-tester` found 5 bugs that tests and three review rounds missed.
- **Fresh implementer per lane kept contexts small:** 67–226k each, none near the 500k hand-off.

## Went badly

1. **The worker session's context grew across runs.** Every run resumes the same session, so an opus
   turn read on average ~132k tokens from cache in R4 and ~230k in R7–R8. Opus in R7–R8 cost $5.42
   (18% of the task) just to orchestrate the UI check over 82 turns.
2. **The UI check took 22% of the cost and 7 environment starts.**
   - Engine bug: a service with an `image` gets its `command` wrapped in `sh -c`
     (`engine/src/infrastructure/dev-server/docker-dev-server.ts:419`), so the compose-style
     `command: "--default-authentication-plugin=… --skip-log-bin"` for `mysql:8.0` became
     `sh -c "--…"` and mysqld never started. One attempt lost.
   - Worker plan error: `php artisan serve` dropped the env (`DEMO_PERSONA_SWITCHER`) for its child
     process; one attempt checked nothing.
   - `ui.maxStartAttempts = 3` per run then forced an extra run (R8).
3. **The worker stopped itself four times and nothing resumed it** (after R4, R5, R6 by budget,
   after R7 by start attempts). The owner wrote "continue" four times; ~13 min of idle time in total,
   with `waitingFor: —` shown meanwhile. No run came near the $10 cap (max $8.35).
4. **Owner messages sat unread while a subagent ran** (22:43 message read only after lane L2 ended,
   ~6 min later), with no "not yet read" state in the UI.

## Proposals

No single change would have saved ≥ 15% of the task: by the spec's rule the run was in order. The
largest:

| Change | Projected saving | Basis |
|---|---|---|
| Run the UI check and PR in a **fresh session with a file hand-off** instead of resuming a ~230k-context session | ~7–10% (estimate; 7% for the threshold) | opus in R7–R8 $5.42; ~60k instead of ~230k context cuts cache reads ~4× |
| **Fix the `sh -c` wrapping for image services** and raise `ui.maxStartAttempts` to 5 | ~5–8% (estimate) | two wasted attempts in R7; R8 partly exists only because of the attempt cap |
| On Context, **delegate source reading only** — opus read 27 files and also sent the same docs to `context-researcher` | ~2–3% | R2 $1.59, ~$0.6–0.9 of it the duplicate read |

Owner-time proposals (no token saving):

- **Resume a cleanly self-stopped worker** (STATUS Next 13), or at least raise `maxBudgetUsdPerRun` so
  the worker does not stop with $5 left. Removes 4 of the 5 owner nudges and ~13 min idle.
- **Show `waitingFor: owner`** when a task is idle mid-stage, and a "delivered, not yet read" state for
  owner messages while a subagent runs.
- **Show subagents and skills under each run** in the right panel (STATUS Next 12) — the owner could
  not see that `implementer`, `reviewer` and `ui-tester` ran at all.
