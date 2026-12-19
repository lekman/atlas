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
| `catalog/`                         | The system catalog of the platform, as Backstage entity files |
| `.github/wbs/`                     | The roadmap as a work breakdown tree, and its source items    |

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

## Biome and Its Baseline

`biome.jsonc` extends the whole `@lekman/biome-config` preset
(`configs/all`) with Biome's recommended rules, and `bun run biome` runs
`biome ci` with every warning an error: lint, formatting and import order.
The hooks and CI run it. Biome reads the indentation from `.editorconfig`.
Biome owns the formatting of TypeScript, JSON and CSS; Prettier, through
Trunk, keeps Markdown and YAML.

`complexity/noStaticOnlyClass` is off, because it reports the static-only
classes that `logic-static-classes` asks for.

Code that broke a rule when the preset was turned on is in the baseline.
`baseline` in `architecture.json` lists, for each rule, the files that may
still break it, and each listed file opens with one line per rule:

```ts
// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
```

The baseline may only shrink. A file that is not listed has no such line,
and the architecture check fails a pair that main does not list. When you
fix a file, Biome reports its line as unused: remove the line and the
file's entry together. `biome-ignore-all` is kept for the baseline; to
accept one finding, put `biome-ignore` with a reason on the line above it.

A file changed only by Biome's layout or by baseline lines does not count
as touched, so a reformat does not hold every file it reformats to the
architecture rule.

## Designing a World

Read [Rules Every World Keeps](.claude/rules/worlds.md). Status colours,
plain button words, the real term one step away, motion only from events,
sound only when asked.

## Signed Commits

Commits are signed and show "Verified" on GitHub. `git log -1 --format='%G?'`
must print `G`.
