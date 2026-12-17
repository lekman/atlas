# Dashboard Host

The local MCP server that the sidebar calls as `host:dashboard`. It talks
MCP over stdio.

It is written twice for now. The TypeScript host runs on Bun, from
`src/main.ts`, and is the one to register. The Python host,
`dashboard_mcp.py`, still works, and a later change removes it. Both offer
the same 35 tools with the same names, inputs and answers.

Three things start it:

| Caller                        | How it finds the command                                                      |
| ----------------------------- | ----------------------------------------------------------------------------- |
| The Claude desktop app        | `mcpServers.dashboard` in `claude_desktop_config.json`                        |
| The VS Code planner view      | The same entry in the Claude desktop config                                   |
| The Atlas server (`/sidebar`) | `ATLAS_DASHBOARD_MCP_COMMAND`, see [Architecture](../../docs/architecture.md) |

The sidebar artifact calls the server by name only, so it never needs a
path.

## Files

The TypeScript host is a library and a thin entry. The tools' rules take
every outside system as an argument and keep no state outside the object
that holds them, so the Atlas server can serve the same tools later.

| Where                                                                        | What it holds                                                                                                                              |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| [`packages/dashboard-host`](../../packages/dashboard-host)                   | The rules and the ports: Herdr, the worklist, Commander, the tool list. No process, request or clock                                       |
| [`packages/dashboard-host-adapters`](../../packages/dashboard-host-adapters) | The real systems: `hc`, the files, the task database, Commander, the Atlas server, GitHub. `DashboardHost` builds every tool from settings |
| `src/main.ts`                                                                | The stdio entry: reads the environment, builds `DashboardHost`, serves it over MCP                                                         |
| `src/settings.ts`                                                            | Reads the environment variables below into the host's settings                                                                             |
| `src/mcp-server.ts`                                                          | The MCP server named `dashboard`, version 1.0.0                                                                                            |
| `src/jira/main.ts`                                                           | The Jira read the Refresh button runs, in place of `sync_jira.py`                                                                          |

Three Python files stay, and the TypeScript host uses them:

| File               | Why it stays                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `sync_events.py`   | Reads the calendar feeds with Python's iCalendar libraries, through `uv`, as before          |
| `host_network.py`  | A separate launchd job that reports this machine's network. It is not part of the MCP server |
| `release_state.py` | In the configuration folder. `release_status` runs it with `/usr/bin/python3`, as before     |

The Python host's files:

| File                | What it does                                                              |
| ------------------- | ------------------------------------------------------------------------- |
| `dashboard_mcp.py`  | The server: the tool list, the worklist, task actions, Commander requests |
| `host_config.py`    | Where the configuration folder and the vault are, and the client maps     |
| `tasks_source.py`   | Reads and writes the task database through its MCP server                 |
| `herdr.py`          | Reads Herdr's terminals and the Claude transcripts behind them            |
| `sync_tasks.py`     | Parses `Dashboard.md` into worklist items                                 |
| `dashboard_edit.py` | Ticks or moves one `Dashboard.md` item                                    |
| `sync_events.py`    | Reads the calendar feeds for the Refresh button                           |
| `sync_jira.py`      | Reads the Jira tickets for the Refresh button                             |
| `admin_pack.py`     | Reads Admin's finance pack on this machine for Radar's Finance area       |

## Configuration

The code holds no endpoints, tokens or client names. They live in a
configuration folder outside the repository, named by environment variables:

| Variable               | What it sets                                    | Default                        |
| ---------------------- | ----------------------------------------------- | ------------------------------ |
| `DASHBOARD_HOME`       | The configuration folder                        | This folder                    |
| `DASHBOARD_VAULT`      | The Obsidian vault that holds `Dashboard.md`    | The parent of `DASHBOARD_HOME` |
| `DASHBOARD_RELAY_ONLY` | `1` offers the Commander tools and nothing else | Off                            |
| `ATLAS_SERVER_URL`     | The Atlas server that answers the calls instead | Off                            |
| `HERDR_HC`             | The `hc` command Herdr's tools run              | `~/.local/bin/hc`              |

The configuration folder holds:

| File               | What it holds                                                                 |
| ------------------ | ----------------------------------------------------------------------------- |
| `clients.json`     | Client group headings, display names and GitHub organisations, per client key |
| `tasks.json`       | The task database URL, the Keychain service for its token, the client map     |
| `commander.json`   | The Commander endpoint and its token                                          |
| `feeds.json`       | Calendar feeds                                                                |
| `jira.json`        | Jira site, email and token. The Keychain sign-in from Atlas's Settings wins   |
| `release_state.py` | Optional. The release check behind `release_status`                           |

`feeds.json` maps a customer key to its calendar. A value is an ICS link,
or `{ "graph": "<account>" }` to read the mailbox through Microsoft Graph
with the [ai-toolkit calendar package](https://github.com/lekman/ai-toolkit/tree/main/packages/calendar).
Use Graph when the published link shows free and busy times only, with no
meeting titles. `sync_events.py` runs that package's `events.ts`, found
beside the `cli` path in `~/.claude/calendar.json`, with `--account
<account>`, so the account must be set up and signed in on this machine
first. Keys that start with `_` are notes and are skipped.

```json
{
  "halcyon": "https://outlook.office365.com/owa/calendar/…/calendar.ics",
  "kestrel": { "graph": "kestrel" }
}
```

`host_config.py` describes the shape of `clients.json`. A missing file turns
off the feature that reads it rather than stopping the server.

Radar's Finance area reads Admin's finance pack through the `admin_pack`
tool. The tool finds the pack from `adminPack` in
`~/.claude/commander/day.json`, a path with `{date}` in it, and reads the
newest pack of the last two weeks, as JSON or as a note with a JSON block.
The pack holds real money, so the tool reads it on each call, stores
nothing, logs no part of it, and the Atlas server refuses to pass it on.
`COMMANDER_DAY_CONFIG` names another configuration file, for tests.

## Registering It

Point the caller at a checkout of this repository on `main`, install its
packages once, and set the configuration folder.

```sh
cd /path/to/atlas && bun install --frozen-lockfile
```

Then, in `claude_desktop_config.json`, give `bun` by its full path, because
the desktop app starts servers with a short `PATH`. `command -v bun` prints
it.

```json
{
  "mcpServers": {
    "dashboard": {
      "command": "/Users/you/.bun/bin/bun",
      "args": ["/path/to/atlas/apps/dashboard-host/src/main.ts"],
      "env": { "DASHBOARD_HOME": "/path/to/vault/_Dashboard Sync" }
    }
  }
}
```

### On a Machine That Is Not the Server

Set `ATLAS_SERVER_URL` in `env` to the Atlas server's address, such as
`https://server.example.ts.net`. Each call then goes to that server, so every
machine reads and changes one worklist, and this machine needs no
configuration folder for it. Two tools still run here: `admin_pack`, because
the finance pack never leaves the machine that holds it, and `atlas_events`,
which reads the same server's event log. `ATLAS_SERVER_URL` is used instead of
`atlas.json` there. A relay (`DASHBOARD_RELAY_ONLY`) ignores the setting.

When the server does not answer, a call fails and says so. If a change may
have been made before the answer was lost, the words say that too. It never runs on
this machine instead, because each machine could then change its own copy.

To go back to the Python host, set `command` to `/usr/bin/python3` and the
argument to `/path/to/atlas/apps/dashboard-host/dashboard_mcp.py`.

The Atlas server starts the command with the MCP SDK's default environment
(`HOME`, `LOGNAME`, `PATH`, `SHELL`, `TERM`, `USER`), so a `DASHBOARD_HOME`
set on the server never reaches this process. Set it inside the command with
`env`, quoting the whole assignment when the path holds spaces:

```sh
ATLAS_DASHBOARD_MCP_COMMAND='/usr/bin/env "DASHBOARD_HOME=/path/to/vault/_Dashboard Sync" /Users/you/.bun/bin/bun /path/to/atlas/apps/dashboard-host/src/main.ts'
```

Quit and reopen the Claude desktop app after a change, because it starts the
server once, when it opens.

### More Than One Desktop App

Each copy of the desktop app has its own configuration folder and its own
`claude_desktop_config.json`. A second copy made with a tool such as Duplex
runs with its own `--user-data-dir`, so it does not read the main app's
`mcpServers`. Register `dashboard` in every copy that opens Atlas, then quit
and reopen that copy.

Without it, the page in that copy cannot reach this server and shows the
stored copy. That happened on 18 Nov 2026 with a Duplex copy whose folder
was `~/Library/Application Support/Duplex/claude-2/data`.

Each copy is also signed in to its own Claude account, with its own
claude.ai connectors (Google Calendar, Microsoft 365, monday.com, GitHub,
Cloudflare D1). A panel that needs a connector says it "isn't connected"
until that account connects it, even when `dashboard` works.

## Herdr Agents

`herdr_agents`, `herdr_thread`, `herdr_screen` and `herdr_commands` read,
and `herdr_upload` writes to,
[Herdr](https://herdr.dev), which runs coding agents in terminals on each
machine. They call herdr-core's `hc` command by its full path,
`~/.local/bin/hc`, because apps that launchd or the Claude app start have
no `~/.local/bin` on their `PATH`. Set `HERDR_HC` to use another path.
Without `hc`, each tool answers that Herdr isn't installed.

| Tool             | Reads                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `herdr_agents`   | `hc ls`: every terminal on this computer and on the machines added to it. For a blocked terminal, `hc get` adds the reason and the waiting question                                                                                                                                                                                                                    |
| `herdr_thread`   | The Claude transcript behind one terminal, from the session record of the terminal's foreground process, on that terminal's machine through `hc exec`                                                                                                                                                                                                                  |
| `herdr_screen`   | `hc read --json`: the text on one terminal's screen, plain with no colour. `lines` (at most 1000) adds that many lines of history above the screen                                                                                                                                                                                                                     |
| `herdr_commands` | The slash commands the Claude Code session in one terminal can run, read on that terminal's machine through `hc exec`: Claude Code's own, the user's and the project's `.claude/commands` and `.claude/skills`, and each enabled plugin's skills and commands as `plugin:name`. Only each one's name and the one-line `description` from its front matter are read out |
| `herdr_upload`   | Writes files attached to a message beside the agent in one terminal, in one `hc exec -i` call with a tar archive on its input, and returns each file's path. See below                                                                                                                                                                                                 |

The console's Terminal view shows the Claude session as a chat. It calls
`herdr_thread` with `detail` while the view is on screen and the page is
visible: every 1.5 seconds for 12 seconds after the view opens or a line is
sent, every 5 seconds after that, and less often after an error. Each read
passes the last read's `size` as `after`, so it returns only the new steps.
It calls `herdr_screen` at the same pace in place of `herdr_thread` when the
reader picks Screen, or when the terminal has no Claude transcript. It never
reads both. Claude desktop allows an artifact 30 calls a minute to local MCP
servers, shared by every tool on the page, and refuses the rest with
`rate_limited`. Its log, `~/Library/Logs/Claude/main.log`, records each
call and refusal under `[ArtifactHostTools]`. The screen text is returned as `hc` gives it, cut to its last 262,144
characters; the console removes control characters before it shows it.

On a hub (a machine with the other machines added), one call sees every
machine. The Claude app on the MacBook asks the MacBook's Herdr, and the
Atlas server's `/sidebar` asks the Mac mini's.

`herdr_thread` reads at most 512 KB from the end of the transcript, and
returns `size`, the end of the last whole line it read. Pass that back as
`after` to read only what was written since. A line Claude is still writing
is left for the next read. A single line longer than the read window (a
large tool result) cannot be read whole, so it is skipped, finished or not,
and the cursor moves past it. It runs `tail` through `hc exec`, because
`hc file read` refuses files over 64 MB and long transcripts are larger.
It searches every account folder in the home folder (`~/.claude`,
`~/.claude-*`), so a session started with a `CLAUDE_CONFIG_DIR` elsewhere is
not found.

With `detail`, `herdr_thread` returns each step with an `id`, a tool call's
input as indented JSON and its `toolUseId`, each result joined to its call,
and, for the agent's steps, the reply's `messageId` and
`usage.output_tokens` as `outputTokens`. Thinking is returned as a step
with its first 4,000 characters, which the chat keeps folded. Long inputs
and outputs keep their start and end.

The chat draws an Edit or MultiEdit call as a diff, a Write call as the file
and a TodoWrite call as a checklist, so these four get their input whole, up
to 65,536 characters each. Past that, each long text (`old_string`,
`new_string`, `content`) keeps its start, cut at a line break, and the list
of a TodoWrite call keeps its first items. The step's `inputCut` names each
text that was cut, as a JSON Pointer such as `/old_string` or
`/edits/1/new_string`, and the chat says the call was cut short. One read
spends at most 262,144 characters on these inputs, the newest first; older
ones get 3,000 characters, cut the same way. See
`packages/dashboard-host/src/herdr/reading`.

`herdr_commands` is called once per terminal for the life of the console
page: when an agent's page opens, for the slash menu and the Shortcuts
panel.

`herdr_upload` takes the terminal and each file's name and bytes in base64,
never a folder. It writes them to a new folder,
`$TMPDIR/atlas-uploads/<terminal>/up.XXXXXX/`, on the terminal's machine,
made with `mktemp -d` so nothing already there can redirect a write. It
refuses when `atlas-uploads` or the terminal's folder is a symbolic link or
belongs to another user. Names lose any folder, leading dots and characters
other than letters, digits, `.`, `_` and `-`. Two names that differ only in
case get a number, as `Plan.md` and `plan-2.md`, so neither overwrites the
other on a volume that ignores case. A number never repeats a name the
message gave, so a path that ends in a name the sender gave is that file. A
write that fails removes its folder. One message carries at most 20 files,
10 MB each and 25 MB in all. The Atlas server's own route refuses tool
arguments over 64 KB, except `herdr_upload`'s, which may weigh 36 MB: 25 MB
of files as base64, with the names and the JSON. It stops reading a body as
soon as it passes the limit.

`herdr_answer` answers what a blocked terminal waits on, once Herdr's
status line still names the question or prompt the reader saw.

- **A question from AskUserQuestion.** `answers` holds one entry for each
  question of the call, in order: `{question, picks, other}`, where
  `picks` are choices by label and `other` is an answer in your own words.
  The host reads the dialog on the screen before each group of keys: before
  each question, and again after ticking its rows. It ticks or picks each
  question's rows and types `other` into its Type something row. A dialog
  with tabs, which is any call of several questions or one multi-select
  question, ends on a Review your answers screen; the host checks it
  against the answers before it presses Submit answers. A single
  single-select question has no review, so its keys go without one. The
  older `choice` or `text` answers one question.
- **A permission prompt.** `choice` picks one of the prompt's rows by the
  label `herdr_agents` read from the screen. `text` gives your own words on
  the No row: in Claude Code 2.1 the host presses Tab on No, checks that
  the row now reads "No, and tell Claude what to do differently", and types
  the words. Approve picks the plain Yes, and Reject presses Escape.

For a blocked terminal, `herdr_agents` adds `questions`, every question of
the waiting call from the transcript, or a permission prompt's rows as
`options` with `otherOption` when one row takes your own words.

`herdr_send` to a terminal that waits on a call of one question gives the
message as the question's own-words answer, as `herdr_answer` does, and the
same for a permission prompt with a row for own words. A call of several
questions needs an answer for each, so `herdr_send` refuses it; answer it
from the form, or with `herdr_answer` and `answers`. It refuses a prompt the host
cannot read, and says to answer it from its card, so Enter never picks a
row by mistake.

After changing these tools, redeploy the dashboard host on each machine
that runs it, and declare `herdr_commands` and `herdr_upload` on the console
artifact, so the page may call them.

Run the TypeScript tests with `bun test packages/dashboard-host packages/dashboard-host-adapters apps/dashboard-host`,
and the Python ones with `python3 -m unittest discover -s apps/dashboard-host/tests`.
The screens in the answering tests are the Python tests' screens, byte for
byte.
