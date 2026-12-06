---
name: pr-description
description: Write or update a Jarvis pull request description with an icon-prefixed Logic/Tests/Docs stat line, a short summary, simple schemes of how it works, concrete changes, real validation results and a "Test this branch" section. Use before `gh pr create` or when editing a PR body in this repository.
---

# Pull request descriptions

A reviewer should understand what the PR is, why it exists and how it works in under a minute, and should see
every change without opening the diff first. The shape below is the default; adapt it to the change.

## Required shape

```
> 🧠 **Logic:** … · 🧪 **Tests:** … · 📚 **Docs:** …  ← first, no heading

## Summary                                       ← always, 2–3 short bullets
## What problem it solves                        ← feature and logic PRs
## How it works                                  ← feature and logic PRs: numbered steps + small ASCII schemes
## What changed                                  ← always
## Review notes                                  ← when the diff will surprise a reviewer
## Validation                                    ← always: real results with real numbers
## Screenshots                                   ← when the UI changes
## Not done                                      ← known gaps, open questions, follow-ups
## Test this branch                              ← always, always last
```

`Summary`, `What changed`, `Validation` and `Test this branch` are the minimum. A docs-only or one-line fix PR
may stop there. Keep explicit user requests about headings and omitted sections when updating an existing
description.

## 0. Style rules

- **Bullets everywhere.** No prose paragraphs, Summary included. One idea per bullet, one line where possible.
- **Very simple words.** Explain like to a teammate who has never seen this code. No jargon chains.
- **Elementary schemes.** In `How it works`, numbered bold steps (`**1. The worker draws the page.**`), each
  with a tiny ASCII scheme in a plain code block: boxes, arrows (`──►`, `▼`), `?` for branches. Prefer these
  to Mermaid, which GitHub may not render in every view.
- **Short.** Cut anything a reviewer can get from the diff. A section that reads like an essay is wrong.
- **Lead with the concrete case.** Say what this PR does for its feature first. Mention generality in one
  Summary bullet, not by rewriting the body around an abstraction.
- **Never invent the why.** The motivation comes from the commits, the spec, the ADR, a linked issue or the
  author. If you do not know why a change was made, ask; a confident wrong reason is worse than none.
- **Edit surgically.** When asked to change one section, change only that section and keep the rest word for
  word.

## 1. The change-stat line

Always the first line, a blockquote, no heading above it:

```
> 🧠 **Logic:** +897 / −243 (23 files) · 🧪 **Tests:** +943 / −2 (8 files) · 📚 **Docs:** +0 / −0 (0 files)
```

Generate it; do not count by hand. From the branch's worktree:

```bash
bash .claude/skills/pr-description/scripts/change-stats.sh          # against origin/main
bash .claude/skills/pr-description/scripts/change-stats.sh <base>   # against another base
```

The minus is **U+2212** (`−`), not a hyphen, and the separator is **U+00B7** (`·`). Copy them from the script
output.

Classification: `*.test.*`, `*.spec.*`, `__tests__/`, `__mocks__/`, `e2e/`, `test/` and test-runner configs are
**Tests**; `*.md`, `*.mdx`, `docs/` and `LICENSE` are **Docs**; everything else is **Logic**. The `agent/`
folder (prompts, skills, subagents) is Logic even when it is Markdown, because it changes what Jarvis does.
Keep all three categories in the line even at `+0 / −0 (0 files)`: a visible zero is the point. A vendored
folder counts as Logic; say so in `Review notes`.

## 2. Body sections

**Summary.** Two or three short bullets: what this adds and for whom. Name the ADR, the spec or the issue
(`ADR-0032`, `docs/specs/visual-spec-explainer.md`) and the PR it builds on (`from #22`).

```markdown
- The spec reaches the owner as a page with diagrams.
- `spec.md` and `plan.md` stay for agents.
- A reply made on the page lands in the composer; the owner sends it.
```

**What problem it solves.** 3–5 bullets: the situation now, what is wrong or missing, the expected behavior,
and what is deliberately left untouched.

**How it works.** Numbered bold steps, each with a one-line explanation and a tiny scheme:

````markdown
**2. The engine serves it sandboxed.**

```
explain.html ──► GET /api/tasks/:id/explain
                       │
          CSP: sandbox, no network ──► frame
```
````

Put "why this way" as a bullet here or in `Review notes`. No separate `Why …` essay section.

**What changed.** Flat bullets, one change each, present tense, verb first: "Adds …", "Maps …", "Gates … with
`flag`". No sub-bullets. Group by layer (agent, engine, web, shared, docs) only when there are more than about
eight bullets.

**Review notes.** The section reviewers thank you for. Use it for anything that makes the diff misleading:
whitespace-only changes, generated or vendored files (say which and where they come from), a large test-to-logic
ratio, files to regenerate locally before the build works, a part that is only a record (an ADR, a plan).

**Validation.** Concrete results with real numbers, one per line. Never "tests pass".

```
- Typecheck (shared, engine, web): passed
- ESLint: passed with 0 errors
- Engine unit tests: 1420 passed, 1 skipped
- Web tests: 706 passed
```

Say what you did not run or what failed: `e2e: not run (needs Docker)`. A Validation section that quietly
omits a failure is worse than none. Pending CI is not a pass.

**Screenshots.** For UI changes, a before and an after for each changed screen or state, side by side in a
table, with one line per pair that says what to look at. The "before" comes from the base branch, the "after"
from the PR head, with the same viewport, theme and data. Use real screens from the running app, never a
mock-up. `gh` cannot attach images: upload through the PR page (the repository's `user-attachments` flow,
ADR-0014) and use the URLs. The repository is public: check each image for private data first.

**Not done.** What this PR leaves out on purpose or could not finish, and open questions for the owner. Put
them here, above `Test this branch`, not scattered inline.

### Test-focused PRs

Describe the behavior exercised, not just the number of added specs.

- **What changed:** flat scenario bullets with a short **bold leading phrase**, then the trigger and the
  observable result.
- **Review notes:** what is mocked and what is real, cleanup, and scenarios skipped or unresolved. Do not
  claim a mocked UI check proves backend behavior.
- **Validation:** the exact command and its real result.

## 3. Test this branch

Always the last section, always this heading. Jarvis has no preview environment per PR, so say how to run the
change, from the branch's worktree:

```markdown
## Test this branch

- `corepack pnpm --filter @jarvis/web test`
- Open `http://127.0.0.1:5180/chat`, send "Add a Pricing page", open the decision card and press **Open the spec page**.
- Needs: Docker with `jarvis-postgres-1` running and `~/.jarvis/.env` exported (see `LEARNINGS.md`).
```

- Link straight to the screen that exercises the change, not the app root, and state every prerequisite:
  flags, a task in a given stage, data that must exist. A reviewer who sees nothing will assume it is broken.
- A change that only reaches the server after a deploy says so: "Visible on the server after `pnpm run
  redeploy`."
- A docs-only or agent-prompt-only PR: say what to read or which task to start to see the effect, or "Nothing
  to run; docs only."

## Workflow

```bash
# 1. the stat line, then the body in a file outside the repository
bash .claude/skills/pr-description/scripts/change-stats.sh > "$TMPDIR/pr-body.md"
# 2. write the sections after it, then create the PR with a conventional-commit title
gh pr create --base main --title "<type>(<scope>): <what changes>" --body-file "$TMPDIR/pr-body.md"
# 3. an update later: edit the body file, then
gh pr edit <number> --body-file "$TMPDIR/pr-body.md"
```

Remove the temporary file afterwards. Nothing in the repository enforces this format, so check the body
against the shape above before you create the PR.

## Voice

- Plain declarative sentences. No "This PR …", no selling, no adjectives doing persuasion.
- Backticks on every identifier, flag, path, package and env name.
- Sentence-case `##` headings.
- 🧠 for Logic, 🧪 for Tests, 📚 for Docs in the stat line only. No decorative emoji in headings or bullets.
- No AI attribution or generation notices anywhere in the body.
- Public repository: no secrets, host names, IP addresses, customer or personal data in text or screenshots
  (see the `security-review` skill).
- A table for attribute/value or name/meaning pairs; bullets for everything else.
- Write what a reviewer cannot get from the diff: why this shape, what it deliberately excludes, what to click.
  Never narrate the diff line by line.
