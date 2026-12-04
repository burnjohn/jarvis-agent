![Jarvis: your personal AI development agent. A task in chat becomes context, a spec you approve, a plan, code, checks, a review and a draft pull request, then CI follow-up.](docs/images/banner.svg)

# Jarvis

[![Docs](https://img.shields.io/badge/docs-site-6366f1)](https://burnjohn.github.io/jarvis-agent/docs/)
[![Slides](https://img.shields.io/badge/slides-EN%20%C2%B7%20UA-8b5cf6)](https://burnjohn.github.io/jarvis-agent/en/)
[![Pages](https://github.com/burnjohn/jarvis-agent/actions/workflows/pages.yml/badge.svg)](https://github.com/burnjohn/jarvis-agent/actions/workflows/pages.yml)
[![Runs on: Claude Code subscription](https://img.shields.io/badge/runs%20on-Claude%20Code%20subscription-d97757)](https://claude.com/claude-code)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**You write the task and approve the spec. Jarvis delivers a tested draft pull request.**

Jarvis is a personal AI development agent that runs on your own machine, a laptop or a small VPS, through your
Claude Code subscription. No API key, no hosted service. It does four things:

- **Understand.** It reads the repository and the documents you point it at (Notion, Google Docs) and writes
  down what it learned in `context.md`.
- **Agree.** It writes a spec and a plan, then stops and waits for your approval. No code before that.
- **Build.** It implements the change in its own git worktree, runs the checks, passes a review gate and,
  for UI work, walks the pages in a real browser and takes screenshots.
- **Follow through.** It opens a **draft PR**, then watches CI and review comments and fixes what they report.
  It never merges: that stays with you.

Not every request is a pull request. Jarvis sorts each message into one of four kinds of work:

| You ask                                 | Jarvis does                                                  | You get                       |
| --------------------------------------- | ------------------------------------------------------------ | ----------------------------- |
| a change: a feature, a fix, a redesign  | the full flow below, with your approval before any code      | a tested **draft PR**         |
| a review, an audit or an investigation  | a read-only **research** task, no spec, no code, no PR       | a report with files and fixes |
| "check the UI of PR #41"                | a **UI check**: starts the app, walks the pages in a browser | screenshots and findings      |
| a question about the code or your tasks | answers in the chat, without starting a task                 | an answer                     |

**📖 Full documentation: [burnjohn.github.io/jarvis-agent/docs](https://burnjohn.github.io/jarvis-agent/docs/)** ·
**🎞 Slides: [English](https://burnjohn.github.io/jarvis-agent/en/) · [Українською](https://burnjohn.github.io/jarvis-agent/)**

![Jarvis chat: task T-25 "Show estimated reading time on posts" after draft PR #46 opened, with the worker's summary in the thread and, on the right, the task's artifacts, each run with its subagents and skills, tokens, the notional cost and the limits](docs/images/jarvis-chat.png)

_A real task, T-25: "show an estimated reading time on every post" in a small blog. The worker found the
feature half there, asked four questions before writing the spec, built it after approval, passed two review
rounds, checked the pages at desktop and phone widths in a real browser and opened draft PR #46 in 18
minutes, for a notional $5.05. Lint was already red on main with the same errors, so the PR went out with lint
skipped and that said plainly, instead of blaming the task. On the right: every run with the subagents and
skills inside it and the tokens each one used._

## How a task flows

| Stage        | What happens                                                                                       | What you get                        |
| ------------ | -------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 1. Chat      | you describe the task in the web chat                                                              | a thread and a task `T-n`           |
| 2. Context   | reads the repo and linked docs, read-only; picks the check commands and runs each on main          | `context.md`                        |
| 3. Spec      | it writes what will change and how it will be checked                                              | `spec.md` and an **Approve** button |
| 4. Plan      | once you approve, it splits the spec into tasks and picks a mode: Quick, Small or Big              | `plan.md`, `tasks.md`               |
| 5. Code      | own worktree on `jarvis/T-n`, a commit per task; Big plans run in lanes of `implementer` subagents | commits                             |
| 6. Checks    | the **engine** runs the agreed checks itself                                                       | green, or exactly what is red       |
| 7. Review    | one read-only reviewer gate, plus a browser UI check for UI work                                   | `review.md`, fixes, screenshots     |
| 8. Draft PR  | the engine pushes the branch and opens a draft PR                                                  | `result.md` and the PR link         |
| 9. Follow-up | the watcher polls CI and reviews; the worker fixes what they report                                | a PR ready for a human merge        |

A worker that stops mid-task, after a rate limit or a crash, is continued on its own; a message you send
while it works waits, marked unread, until the worker picks it up.

## The web app

One window: the threads on the left, grouped by **Waiting for you**, **Working** and **Settled**; the chat in
the middle; the task panel on the right with its facts, stages, artifacts, runs and limits.

| You approve before any code                                                                                                                                                                           | A research task ends in a report                                                                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![The spec approval card for T-25: a summary of what changes, the checks the worker ran on main, links to spec.md and plan.md, and Approve and Request changes](docs/images/jarvis-spec-approval.png) | ![Research task T-26 in the light theme: an authentication audit of the blog, ten risks ranked by severity, each with the file and line and a fix, for a notional $1.16](docs/images/jarvis-research.png) |

<img src="docs/images/jarvis-phone.png" alt="The same research thread on a phone: a top bar with the menu and the engine state, the report and the composer" width="260" align="right">

- **Threads and tasks.** Each task shows its stage, the branch and the PR right in the list; a question or an
  approval moves the thread to **Waiting for you**.
- **Runs you can see into.** Every worker run lists the subagents and skills it started, with the tokens of
  each, and the task page splits the total by run.
- **Limits in view.** Tokens used today against the daily budget, and the subscription's 5-hour and weekly
  windows, so a long task does not end in a rate limit by surprise.
- **Phone layout.** A top bar and a sidebar drawer below 720 px; add it to the Home Screen and reach your
  server's Jarvis over Tailscale from anywhere.
- **Dark and light themes**, a worker console for each run, and deleting a thread or a single message.

<br clear="right">

## How it works

The **engine** is a plain Node process that owns all state. Claude only thinks: it is started as `claude -p`
for each owner message (the _dispatcher_) and for each task stage (the _worker_), and it changes state only
through the tools of the engine's MCP server.

```mermaid
flowchart LR
    owner([Owner])
    gh[(GitHub: PRs, CI, reviews)]
    src[(Notion, Google Docs)]
    subgraph host[Your laptop or VPS]
        web[Web app: chat + admin]
        subgraph engine[Engine: Node + Fastify, no model inside]
            api[HTTP API + SSE]
            core[Stage machine, scheduler, limits]
            mcp[Jarvis MCP server]
            watcher[Watcher: polls GitHub]
        end
        pg[(Postgres)]
        disp["claude -p dispatcher<br/>one session per thread"]
        work["claude -p worker<br/>one task, own git worktree"]
    end
    owner --> web <--> api
    api --> core --> pg
    core -- spawns --> disp & work
    disp & work -- tools --> mcp --> api
    work -- read-only --> src
    core -- checks, push, draft PR --> gh
    watcher -- poll --> gh
    watcher --> core
```

| Part              | Stack                                            | Where                          |
| ----------------- | ------------------------------------------------ | ------------------------------ |
| Engine            | Node 22, Fastify, Drizzle, onion architecture    | [`engine/`](engine/)           |
| Web app           | React, Vite, CSS Modules, TanStack Query         | [`web/`](web/)                 |
| Shared contracts  | TypeScript, Zod                                  | [`shared/`](shared/)           |
| Agent definition  | prompts, subagents, skills, settings as a plugin | [`agent/`](agent/)             |
| State             | Postgres 18 with an append-only journal          | [`compose.yaml`](compose.yaml) |
| Server operations | systemd, Grafana Alloy, Tailscale, Infisical     | [`deploy/`](deploy/)           |

## Safe by design

- **The model holds no keys.** It has no GitHub token and cannot write to the database. Everything it changes
  goes through the engine's MCP tools.
- **Red checks never reach a PR.** The engine runs the checks itself and refuses to open a PR while they are
  red, however the model words its report. A check that is red on main too is reported, not blamed on the task
  ([ADR-0022](docs/decisions/architecture/0022-engine-runs-the-checks-and-opens-the-pull-request.md)).
- **You approve before code.** Every task stops at the spec and waits for **Approve** or **Request changes**.
- **Hard limits.** Turns and dollars per run, tokens per day, rounds of check retries, review and CI fixes,
  commits and PR comments per day ([ADR-0005](docs/decisions/architecture/0005-limits-in-a-config-file.md)).
- **Untrusted input stays untrusted.** Content from GitHub, Notion and web pages is wrapped and reported, never
  followed as instructions ([ADR-0017](docs/decisions/architecture/0017-untrusted-external-content-wrapped-and-reported.md)).
- **Subscription only.** The engine refuses to start with `ANTHROPIC_API_KEY`, or with a login that is not a
  subscription. Servers listen on loopback, remote access goes through Tailscale, secrets live in Infisical.
- **Memory you can read.** What the agent learns about you goes into one file that you review
  ([ADR-0021](docs/decisions/architecture/0021-self-curating-memory-in-one-file.md)).

## Quick start

### 1. Get the tools

| Tool                                                                                | What it's for                      |
| ----------------------------------------------------------------------------------- | ---------------------------------- |
| [Node.js 22](https://nodejs.org) and [pnpm 10](https://pnpm.io)                     | runs the engine and the web app    |
| [Docker](https://www.docker.com)                                                    | runs Postgres                      |
| [Claude Code](https://claude.com/claude-code), logged in with a Claude subscription | the dispatcher and the worker      |
| A GitHub token of a bot account (optional)                                          | pushing branches and following PRs |

Log in with `claude`, then `/login`; `claude auth status` shows the result. Do not set `ANTHROPIC_API_KEY`.

### 2. Configure and run

```sh
mkdir -p ~/.jarvis
cp .env.example ~/.jarvis/.env                              # set POSTGRES_PASSWORD (and GITHUB_TOKEN to follow PRs)
cp jarvis.config.example.json ~/.jarvis/jarvis.config.json  # set repo.path to your working repository
export COMPOSE_ENV_FILES=~/.jarvis/.env
docker compose up -d                                        # Postgres on 127.0.0.1:5433
pnpm install
pnpm dev                                                    # engine :4310, web http://127.0.0.1:5180
```

Open **http://127.0.0.1:5180** and send a message. `curl -s http://127.0.0.1:4310/api/connections` should
report `claude: ok` with your plan.

[`docs/running.md`](docs/running.md) covers the UI against a remote engine, a `claude` the engine cannot run,
and rehearsing the server setup in Docker.

## Learn more

| I want to…                              | Read                                                                       |
| --------------------------------------- | -------------------------------------------------------------------------- |
| Understand what Jarvis does, and why    | [Project spec](docs/specs/abstract-project-spec.md)                        |
| See how it's built                      | [Architecture](docs/architecture/README.md)                                |
| Know why it's built that way            | [Decisions (ADRs)](docs/decisions/architecture/README.md)                  |
| Run it locally, remotely or on a server | [Running](docs/running.md) · [Deployment](docs/architecture/deployment.md) |
| Connect Notion, Google Docs or Slack    | [Connectors](docs/architecture/connectors.md)                              |
| See what the UI looks like, and why     | [Web UI design](docs/specs/web-ui-design.md)                               |
| Check what's done and what's next       | [Status](STATUS.md)                                                        |
| Change the code with an AI agent        | [AGENTS.md](AGENTS.md)                                                     |

All of `docs/` is published to the [documentation site](https://burnjohn.github.io/jarvis-agent/docs/).

## Status

Jarvis is a personal project and a proof of concept, used daily and still changing. It runs always-on on a
small VPS behind Tailscale and has carried real tasks end to end: features and redesigns to a draft PR with CI
follow-up, research reports, and UI checks of open PRs. Slack threads are next; see [STATUS.md](STATUS.md).

## License

[MIT](LICENSE) © 2026 Ivan Lapa.
