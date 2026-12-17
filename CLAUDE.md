# CLAUDE.md

Guidance for Claude Code (and anyone else) working in this repository. The
enforceable rules are in [.claude/rules/](.claude/rules/) and load
automatically.

## What This Repository Is

Atlas is a live map of agents, clients and the work between them: groups of
AI agents and scripts, which client each serves, and the requirements,
backlog, open questions and decisions they connect to. It is the
graphical, game-like interface for a task database and its APIs, and draws
the work as a world you choose. Six worlds are built; Astronomer and Mariner are the first release.

**This repository is public under the MIT licence.** Nothing that
identifies a client, an employer, a person at either, or an engagement may
appear in it, in any file or commit message. Use the invented dataset in
`packages/fixtures`. Read [No Client Content, Ever](.claude/rules/client-content.md)
before writing an example.

## Commands

Use `task` rather than calling `bun` directly. `task --list` shows all.

```bash
task setup           # One-time: tools, dependencies, hooks, browser, term list
task quality         # Lint, typecheck, unit tests, story tests, client content
task storybook       # http://localhost:6006
task server          # http://127.0.0.1:7400, the web app and API on the invented data
task security        # Secrets, dependency CVEs, workflow configuration
```

One test file: `bun test packages/core/tests/core.test.ts`. One test by
name: `bun test -t 'substring'`.

## Layout

| Path                               | What it holds                                                 |
| ---------------------------------- | ------------------------------------------------------------- |
| `packages/core`                    | Data model, events, needs-you, boundary rules. Zod, no React  |
| `packages/fixtures`                | The invented dataset and a scripted day of events             |
| `packages/worlds`                  | Layout, scene, canvas and SVG renderers and sounds, per world |
| `packages/ui`                      | React components and their stories                            |
| `apps/server`                      | Bun, SQLite, the task database reader, the API and MCP tools  |
| `apps/web`                         | The web app the server serves: the full view on live data     |
| `apps/storybook`                   | Storybook configuration, story tests, the Pages build         |
| `apps/plugin`                      | Claude Code plugin: hooks report subagents and prompts        |
| `apps/claude-accounts`             | A command to register each Claude account in its own folder   |
| `apps/backup`                      | Copies both databases hourly, and one a day off the machine   |
| `apps/dashboard-host`              | The `host:dashboard` MCP server the sidebar calls, over stdio |
| `packages/dashboard-host`          | The dashboard host's tools: rules and ports, no I/O           |
| `packages/dashboard-host-adapters` | The dashboard host's real systems: `hc`, files, HTTP          |
| `packages/keychain`                | Sign-ins to other services, in the macOS Keychain             |
| `packages/architecture`            | The architecture rule as checks: roles, small files, Biome    |
| `docs/`                            | Architecture, worlds, contributing, repository settings       |

Planned next, not yet here: the installable iPhone app (a PWA) in
`apps/web`, `apps/artifact` (the Claude desktop sidebar build), and the still SVG map in `apps/plugin`. See [Architecture](docs/architecture.md).

## Skills Come From lekman/ai-toolkit

[.claude/settings.json](.claude/settings.json) declares the
[lekman/ai-toolkit](https://github.com/lekman/ai-toolkit) marketplace and
enables `git`, `tone` and `dependabot`. Use `tone` for any Markdown.

## The Commit Hooks

Husky owns the hooks. `bun install` reinstalls them through `prepare`.

| Hook         | Runs                                                                                  |
| ------------ | ------------------------------------------------------------------------------------- |
| `pre-commit` | Identity, client content in staged files, `trunk check`, typecheck                    |
| `commit-msg` | Client content in the message                                                         |
| `pre-push`   | The above, unit tests, story tests, the security sweep, client content in all history |

**Never use `--no-verify`.** A hook in `.claude/hooks/` blocks it for
agents. See [Security Gates Are Not Optional](.claude/rules/security-gates.md).

## Architecture

Every workspace declares a role, and any file a pull request touches follows
[Architecture: Roles, Small Files, Logic Apart From Views](.claude/rules/architecture.md).
`bun run architecture --changed` checks it, as do the hooks and CI.

Some rules are warnings until the files that break them are refactored:
`logic-static-classes`, `barrel-only-reexports`, `noFloatingPromises` and
`noMisusedPromises`. `warnings` in `architecture.json` lists each file that
still breaks one and how many times. A listed file keeps that many as
warnings, a file that is not listed fails on its first, and a count may only
fall. When you fix one, lower its count or remove the file.

## Designing a World

Read [Rules Every World Keeps](.claude/rules/worlds.md). Status colours,
plain button words, the real term one step away, motion only from events,
sound only when asked.

## Signed Commits

Commits are signed and show "Verified" on GitHub. `git log -1 --format='%G?'`
must print `G`.
