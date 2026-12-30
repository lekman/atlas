# Architecture

Atlas is the graphical, game-like interface for your work: it draws
agents, clients and tasks as a world you choose. Since 24 October 2026,
tasks are kept in a separate task database (Postgres on the Mac mini, see
[the plan](plan.md#direction-24-october-2026)). Atlas reads clients,
workstreams and tasks from it, as described in "The Task Source" below.
Atlas's own SQLite file keeps agents, the event log, the score and machine
tokens, and the records of clients the task database does not hold yet.

```mermaid
flowchart LR
  subgraph host["Mac mini, tailnet only"]
    DB[(atlas.db, SQLite)]
    TASKS[(Task database, Postgres)]
    MCP[Atlas MCP server]
    API[HTTP API and event stream]
    MCP --- DB
    API --- DB
    TASKS -- read, every 30 s --> API
  end
  C1[Claude sessions, account 1] -- MCP --> MCP
  C2[Claude sessions over SSH, account 2] -- MCP --> MCP
  G[Gemini CLI] -- MCP --> MCP
  N[n8n workflows] -- MCP --> MCP
  SYNC[Calendar, trackers, GitHub] --> API
  API --> WEB[Web app, iPhone and Mac]
  API --> LOCAL[Local MCP server on the MacBook]
  LOCAL --> ART[Claude Artifact in the desktop sidebar]
  API --> PLUGIN[Claude Code plugin, still SVG map]
```

## What Exists Today

| Package                | Status                                                 |
| ---------------------- | ------------------------------------------------------ |
| `@atlas/core`          | Built. Model, events, needs-you, boundary rules, tests |
| `@atlas/fixtures`      | Built. Invented dataset and a scripted day             |
| `@atlas/worlds`        | Built. Six worlds: layout, canvas, SVG, sounds         |
| `@atlas/ui`            | Built. Shell, live map, panels, stories                |
| `apps/storybook`       | Built. Story tests with axe; published to GitHub Pages |
| `apps/server`          | Started. SQLite, task source, API, stream and MCP      |
| `apps/web`             | Started. The full view, kept live by the event stream  |
| `apps/artifact`        | Next                                                   |
| `apps/plugin`          | Started. Hooks report subagents and permission prompts |
| `apps/claude-accounts` | Built. Registers each Claude account in its own folder |

## The Data Model

Every record carries a **classification** (public, internal,
client-confidential, restricted) and a **boundary** (where it may live).
One client is marked **home**: your own business, drawn at the centre of
every world.

| Record       | Holds                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Client       | Name, whether it is home                                                                                                 |
| Account      | A login an agent runs under, and its runtime (Claude, Gemini, n8n, script)                                               |
| Agent group  | A group of agents serving one client                                                                                     |
| Agent        | Account, host, how it can be reached, status, what it works on, a note, the agent it was launched from if it is a vessel |
| Requirement  | What a client needs to be true                                                                                           |
| Workstream   | A subject a client's work is grouped under, and its place among the others                                               |
| Backlog item | Work, optionally serving a requirement and in a workstream, with state and development tracking                          |
| Question     | What blocks a requirement or item, and who must answer                                                                   |
| Decision     | What was decided, what it settles, the question it came from                                                             |

A backlog item may carry **development tracking** (`development`): where
the code for it stands. Each of its three parts is optional, because work
often has an issue before it has a branch, and a branch before it has a
pull request.

| Part          | Holds                                                                         |
| ------------- | ----------------------------------------------------------------------------- |
| `issue`       | The GitHub issue: key, address, `open` or `closed`. It may repeat the tracker |
| `branch`      | The branch name, and the git worktree's path when the work is on one          |
| `pullRequest` | Number, address, `draft`, `open`, `merged` or `closed`, and its checks        |

Checks are `passing`, `failing`, `pending` or `none`. The SQLite store
does not keep development tracking and the task database does not have it.
It comes from gh-events, as described under "GitHub State", and otherwise
from the invented fixtures and the fake values described under "The
Server".

The map draws a backlog item only when it is in progress or in review, or
planned for a day and not done. Each workstream draws at most five of
those, the most urgent first, and counts the rest on its marker. Work
with no workstream gathers at an "Unsorted" marker. Unscheduled and done
work stays in the data for lists and the day plan.

Everything that changes the picture is an **event**: a message between
agents, an event from an outside system, a signal (every happening an
outside system reports, matched to a record or not), a dispatcher decision,
a status change, a question answered, a vessel launched or returned. The same event drives the
database write, the animation, the log line and the sound.

A **launch vessel** is an agent with a parent: a background agent or
subagent another agent started. `agent-launched` adds it in its parent's
group, account and host, running, with no way to reach it, working the
items it names. `agent-returned` removes it. A launch is refused when the
parent is missing or is itself a vessel, when the new id is already taken
by any record, client or account, or when an item it names is missing. A
return is refused for an agent that is not a vessel. A returned vessel's
activity readings are forgotten, so a new vessel with the same id starts
clean. A decision is refused, with a 409, when its id is taken in the same
way.

A Claude Code session with the plugin in `apps/plugin` launches and
returns its subagents' vessels itself, from the `SubagentStart` and
`SubagentStop` hooks, so a subagent shows without the agent reporting it.
The plugin sends only ids, the subagent's type and fixed notes. See
[the plugin's README](../apps/plugin/README.md).

## Boundaries

What decides a boundary is **which model sees the data**, not where the file
sits. An email read by an agent signed in to your own Claude account has
left the client's boundary even if no file moved.

- An agent that reads client content runs inside the client's boundary,
  under the AI the client has approved.
- Records cross a boundary only as a **card**: id, kind, client, a title
  written for the destination, state, classification, and an opaque
  reference back. `exportCard` in `@atlas/core` enforces the shape and
  rejects a title that still holds an email address, a phone number, a long
  identifier or a URL with a query string.
- A destination that may not hold a record's classification gets only a
  "withheld" marker, so a restricted record shows as a count, never a title.

## The Server

`apps/server` holds the database, the HTTP API, the event stream and the
MCP endpoint, and serves the web app from `apps/web` at `/` on the same
origin. Machine tokens and the import are still to come.

| Route                            | What it does                                                 |
| -------------------------------- | ------------------------------------------------------------ |
| `GET /api/health`                | Whether the server is up, its version, and its source counts |
| `GET /api/dataset`               | Every record, and the last event they include                |
| `GET /api/events`                | The event log after `?after=<sequence>`, oldest first        |
| `POST /api/events`               | Adds one event, writes its effect and streams it             |
| `GET /api/stream`                | Server-sent events after `?after=`, then each new one        |
| `GET /api/items/:id/log`         | One backlog item's log from the task database, newest first  |
| `GET /api/stats`                 | The Star Map's stats cards: the pilot and each star system   |
| `GET /api/digest`                | Open questions, agents idle with open work, then alerts      |
| `GET /api/questions`             | Agents' questions, by `?state=open,answered,delivered`       |
| `GET /api/pull-requests`         | A pull request reference's card, by `?reference=`            |
| `POST /api/questions/:id/answer` | Answers an agent's question; the first answer wins           |
| `POST /api/questions/:id/close`  | Closes one as answered elsewhere, or withdrawn               |
| `POST /mcp`                      | The MCP tools, over Streamable HTTP                          |

The dataset response names the last event it includes in the
`x-atlas-sequence` header, and the web app opens the stream from there, so
no event falls between the two. A stream that reconnects gets what it
missed in pages of 256 events, read as it is sent, and new events wait
until it has caught up. An event and its effect are written in one transaction, so the log and the
records never disagree. A question's row and its event are written in one
transaction too, and the views hear of either only after it commits. The MCP endpoint is stateless and answers in JSON. Its tools write through
the same events as `POST /api/events`, so a tool call reaches the log and
every open view.

The web app keeps the last 200 events it received and lays them over a
reloaded dataset. A dataset older than the oldest kept event is set aside
and loaded once more, and the page keeps its current view meanwhile; a
second one that is still too old gives a warning and no further reload.
When the server refuses an event this page sent, or the request fails, the
page loads the dataset again, so an answer it showed early does not stay
on screen. Of two reloads, only the newer one is shown.

| Tool                  | What it does                                                           |
| --------------------- | ---------------------------------------------------------------------- |
| `list_agents`         | Every agent with its id, client, host and status, and unknown claimers |
| `report_status`       | Sets the agent's status and note: a `status-change` event              |
| `send_message`        | A message between two known agents: an `agent-message` event           |
| `list_my_work`        | The agent's own work, then its client's open work, most urgent first   |
| `ask_question`        | Asks the person 1 to 4 questions; returns at once with the question id |
| `list_open_questions` | Open questions, with who must answer, agents' questions included       |
| `answer_question`     | Answers a question: an agent's goes back to its session as a message   |
| `close_question`      | Closes an agent's question as answered elsewhere, or withdrawn         |
| `launch_vessel`       | Adds a vessel launched from an agent: an `agent-launched` event        |
| `return_vessel`       | Removes a vessel that has finished: an `agent-returned` event          |
| `name_ship`           | Names the agent's ship on the Star Map; its address stays the same     |

### Agents' Questions

A Claude Code session asks the person with `AskUserQuestion`, in a Herdr
terminal or not. In Herdr, Atlas shows the session as waiting on the
person, who answers the dialog in the terminal or from Atlas. A session
that should keep working while it waits asks through `ask_question`
instead, with the `commander:ask` skill in the ai-toolkit `commander`
plugin. A question holds the 1 to 4 questions `AskUserQuestion` takes, with their
options, the asking session's address, account and host, the client and
the task. It moves through three states:

| State       | When                                                                              |
| ----------- | --------------------------------------------------------------------------------- |
| `open`      | Asked. Shown on `/api/digest` and by `list_open_questions`, and a question signal |
| `answered`  | The first answer, or a close. A later answer is a 409 that says when and by whom  |
| `delivered` | The asking session's delivery hook has marked the answer message delivered        |

Each answer goes to the asking session as a message through the tasks
server (`message_send`), which every machine and Claude account reaches.
Every 30 seconds the server sends any answer it could not send yet, and
reads the tasks server back (`message_inbox`): a message marked delivered
moves its question to `delivered`. Set `ATLAS_TASKS_API_URL` and
`ATLAS_TASKS_API_TOKEN_COMMAND` to turn this on; without them answers are
kept and not sent.

Before it sends, the server reserves the question in `question_sends`, and
it keeps the receipt there until the question row holds it. A failed
update or a restart then copies the kept receipt instead of sending again.
A reservation with no receipt means the server stopped during a send. It is
not sent again, and the log says to check the inbox. To settle one, pause
delivery and back up the database. If the tasks server has the message, put
its `id` and `createdAt` as JSON in that row's `receipt`. If it does not,
delete the reservation. Delivery then goes on by itself.

When the call to the tasks server fails, the reservation is removed and
the next pass sends again. That covers a refused or unreachable server, but
a response lost after the tasks server took the message also counts as a
failure, so that answer can reach its session twice.

A card is a question from a client whose boundary keeps the text in its
own tools. It holds a title written for outside use, the task and a link
back (the task's ticket when the session gives none), and no question or
answer text. It is answered in the client's tools and closed here as
answered elsewhere; the session is then told where to read the answer.

A session connects as described in "Who May Connect", below. A request with an Origin header from another site is refused, so a web page
cannot call the tools through a browser on the tailnet.

An event about a missing record is refused with a
404, and a second answer to the same question with a 409. A launch from a
missing parent is a 404; a launch onto a taken id, or the return of an
agent that is not a vessel, is a 409. A posted event
must be `application/json`: another site cannot send that from a browser
without a preflight, and the server answers no preflight. Until machine
tokens exist, any device on the tailnet may post an event.

The server listens on 127.0.0.1:7400 unless `ATLAS_HOSTNAME` and
`ATLAS_PORT` say otherwise. The database file is
`~/Library/Application Support/Atlas/atlas.db` unless `ATLAS_DATABASE`
names another. `ATLAS_SEED=fixtures` seeds the invented dataset into an
empty database. `ATLAS_SEED=<path>.json` seeds a whole dataset from a file
instead, checked against the core schema. A file with real clients is built
on the Mac mini from the vault and kept outside this repository.

`ATLAS_FAKE_DEVELOPMENT=true` shows invented development tracking on
items that GitHub state does not cover. It is off unless set to exactly
`true`.
When on, every backlog item whose tracker is GitHub and that has no
development tracking gets values worked out from its id, tracker key,
title and state, so the same item shows the same values on every read:

| Item state | Invented tracking                                                                                                                                   |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| To do      | The tracker's issue, open                                                                                                                           |
| Doing      | The issue, a branch `feature/<number>-<slug>` on a worktree, and in most cases a draft or open pull request with checks pending, passing or failing |
| In review  | The issue, the branch on a worktree, and an open pull request                                                                                       |
| Done       | The issue closed, the branch, and a merged pull request with passing checks                                                                         |

The values are laid over `GET /api/dataset` only. They are never written to
SQLite, never sent to MCP tools, and never replace tracking an item already
has. `GET /api/health` reports `development: "fake"` while the setting is
on, so nobody mistakes the values for real ones.

### The Task Source

With the task database configured, the server reads its clients,
workstreams and tasks (the `client`, `workstream`, `dashboard_item` and
`item_history` tables) and lays them over SQLite. Every setting is
optional; without `ATLAS_TASKS_HOST` the server serves SQLite alone, as
before.

| Variable                       | What it sets                                                     |
| ------------------------------ | ---------------------------------------------------------------- |
| `ATLAS_TASKS_HOST`             | The Postgres host. Setting it turns the task source on           |
| `ATLAS_TASKS_PORT`             | The port, 5432 unless set                                        |
| `ATLAS_TASKS_DATABASE`         | The database. Needed with the host                               |
| `ATLAS_TASKS_USER`             | A read-only role. Needed with the host                           |
| `ATLAS_TASKS_PASSWORD_COMMAND` | A command that prints the password, such as a Keychain query     |
| `ATLAS_TASKS_POLL_SECONDS`     | Seconds between reads, 30 unless set                             |
| `ATLAS_TASKS_CLIENTS`          | Only these client ids, joined by commas; every client unless set |

The password command runs without a shell: the value is split on spaces,
with quotes holding an argument together, and nothing in it is expanded.
Its output is trimmed and never logged. If it fails, as it can while the
Keychain is locked after a restart, it runs again on the next read.

The merge works one client at a time:

- For every client the task database holds, its client row, workstreams
  and tasks come from the task database and replace SQLite's records for
  that client. A client only the task database holds is added.
- Every other client keeps its SQLite records. Agents, groups, accounts,
  requirements, questions and decisions always come from SQLite.
- The home client in SQLite stays home.
- An agent's `workingOn` follows the task database's claims: the items whose
  `claim_by` names it and that are not done, earliest `claim_at` first. A
  claim names an agent by its id or its name, whatever the case; an id match
  wins over a name match.
- Many sessions never claim, but they log and update the item they work on.
  After its claims, an agent's `workingOn` holds the open items it acted on
  in the last two hours, most recent first. An action is an `item_log` entry,
  or an `item_history` change of `state` or `edited`, whose `by` names the
  agent. Moves, additions, claims and releases do not count, and neither
  does a done item. `by` is matched as the session reader matches a session
  name: the agent's id or name exactly, or followed by `-` (a second session),
  with the name also tried in the task tools' stored form (`Harbour Watch`
  is stored as `harbour-watch`). An author that names no agent is passed
  over and is not an unknown claimer.
- Items of clients the task database does not hold keep their place from
  SQLite, after the claims and actions.
- A claim that names no agent is never turned into one. Health counts them
  under `tasks.unknownClaimers`; the names they used are only in the
  `list_agents` reply, which needs a token, so the claimer can be told its
  Atlas id.
- Dropped tasks are left out. A row that does not match the core model is
  skipped and counted. A reference that the swap breaks (an agent working on
  a task that is gone, a question that blocks one, a task that names a
  missing requirement or workstream) is removed from the served dataset and
  counted, and a question with nothing left to block is left out.

`GET /api/dataset`, the MCP tools and the checks on a launch all read the
merged dataset, so `list_my_work` shows the same claims and open tasks as
the map.

The server reads the task database once before it listens, then every
`ATLAS_TASKS_POLL_SECONDS`, all in one read-only transaction. The actions
come from one query over the last two hours of `item_log` and
`item_history`, grouped to the latest time for each item and author, so a
poll never reads a whole item's log. When a read changes the records,
claims and actions included, the event stream sends `event: refresh` with no id,
so a page's place in the event log stays where it was, and the web app
loads the dataset again. The `atlas` events are unchanged. If the task
database cannot be reached, the server still starts and serves SQLite
alone, logs one line with the error code, and tries again on the next
poll. After a good read, a failed one keeps the last good records.

`GET /api/health` reports the task source as counts only: `source`
(`postgres` or `none`), `clients`, `items`, `skipped`, `lastRefresh`, `ok`,
`dangling`, `ambiguousClaims` and `unknownClaimers`. Health is open
without a token, so it never names a client, a task or a claimer.

### The Item Log

The task database keeps a log for each item in `item_log`: `item_id`, `at`
(a timestamp with time zone), `status` (`todo`, `doing`, `review`, `done`,
`dropped` or `blocked`), `note` and `by`. Agents write to it as they work an
item, so it holds their responses: what they did, what blocks them, and
when they handed the item on.

The log never joins the dataset. An item's log can be long, and a view
shows only the selected item's, so the server reads it on demand, one item
at a time, in its own read-only transaction:

```text
GET /api/items/<id>/log  →  { "entries": [ { "at", "status", "note", "by"? } ] }
```

- The entries are newest first, at most 200. `at` is ISO 8601, a missing
  note is empty text, and `by` is left out when the row names nobody.
- The id must be an identifier (lower-case words joined by hyphens), or
  the answer is `400` before the task database is asked.
- An item the last good read did not hold answers an empty list: an item
  of a client the task source does not cover, including one left out by
  `ATLAS_TASKS_CLIENTS`. Without a task source the answer is also empty.
- When the task database does not answer, the response is `503`, and the
  server logs one line with the error code and nothing from the row.
- The route follows the same sign-in rule as the rest of `/api`.

A row whose status or time does not match the model is left out of the
answer rather than failing it.

Atlas only reads the task database. Task writes (add, update, claim,
complete) belong to the task database's own tasks MCP server. Atlas's MCP
tools stay for what agents tell the map: agents, status, messages,
questions and vessels.

### The Star Map's Stats

`GET /api/stats` answers the `MapStats` shape in `@atlas/core`. It counts
work as a mining game does: a finished task is ore (its effort points:
XS 1, S 2, M 3, L 5, XL 8, unsized as M), its value points are XP (low 1,
medium 2, high 3, very high 4, anything else 0), and the operator is a
pilot whose level n starts at round(100 × (n − 1)^1.5) XP. No money is
counted.

- A task counts on the first day it reached `done`, in the operator's
  time zone, and only while it is still done. A week starts on Monday.
- A streak is working days in a row with a task done, ending today, or on
  the working day before when nothing is done yet today. Weekends neither
  count nor break it. Each client (star system) has its own.
- `systems` lists each client with a task done in the last 14 days or a
  streak above 0.
- The last day, yield (XP per hour) and focus (1 − meeting hours ÷ hours)
  come from the day log. A missing log, or a bad line in it, leaves those
  fields null; it never fails the answer.
- Estimated history from before the task database lives in the server's
  own SQLite table `stats_backfill`. It counts before the cutover and the
  task database from it on, so no task counts twice. When any of it
  counts, `pilot.estimatedBefore` names the cutover.
- Without a task database, a server seeded with the invented dataset
  answers invented stats, so `task server` and the stories show the cards.

| Variable               | What it sets                                                      |
| ---------------------- | ----------------------------------------------------------------- |
| `ATLAS_TIME_ZONE`      | The operator's time zone, which decides today; `Europe/Stockholm` |
| `ATLAS_CAPACITY_FILE`  | The day log; `~/.claude/commander/capacity.jsonl` unless set      |
| `ATLAS_BACKFILL_UNTIL` | The cutover, `YYYY-MM-DD`; `2026-11-01` unless set                |

`bun run --cwd apps/server backfill:import <file.jsonl>` replaces the
table's rows with the file's, in one transaction. Each line is
`{"date", "clientId", "effort", "value", "estimated"}` and holds no title.
A line that does not match is skipped and counted, and the command prints
counts only. The route follows the same sign-in rule as the rest of
`/api`, and answers `503` when the task database does not answer.

### GitHub State

Atlas reads GitHub state from files and calls GitHub only to merge, when
the dispatcher's merge rule is on (see "The Dispatcher", below). A separate
process, gh-events, polls GitHub and writes two files into one folder. Atlas reads them when
`ATLAS_GITHUB_STATE_DIR` names that folder, usually
`~/.local/state/gh-events`. Without the variable, the server behaves as
before.

| File            | What Atlas does with it                                                    |
| --------------- | -------------------------------------------------------------------------- |
| `registry.json` | Every open pull request and issue gh-events watches. Read every 30 seconds |
| `events.jsonl`  | One line per change to a pull request, an issue or a security alert        |

The folder is also watched, so a change is usually read within a second.
gh-events' contract never carries titles, bodies, branch names or logins,
and Atlas checks every item and line against its own schema as well. A
value or an event Atlas does not know is skipped and counted. A
`registry.json` version or a line version other than 1 is refused, and
health says so.

An item matches a GitHub issue when its tracker is GitHub and its tracker
address names the same repository and number, compared without regard to
case. A pull request belongs to an item when it closes the item's issue in
the same repository, or when the item's tracker address is that pull
request. The row's client must be the item's client. A row whose client is
unset or is not an Atlas client is counted as unknown and never shown.

For every item it matches, the reader's values replace any other
development tracking in `GET /api/dataset`:

- `issue` is open while the issue is in `registry.json`, and closed after an
  `issue_closed` event.
- `pullRequest` is `draft` or `open` from the registry, `merged` after a
  `merged` event, and `closed` after a `closed` event (closed without merging). Checks map `SUCCESS` to passing, `FAILURE` and `ERROR` to
  failing, `PENDING` and `EXPECTED` to pending, and no checks to none.
- `branch` stays empty, because the contract has no branch names.

The fake values fill only the items the reader did not match. Like them,
the real values are never written to the records and never reach MCP
tools. When they change, the event stream sends `event: refresh`.

The lines Atlas reads:

| Kind    | Events                                                                                                              |
| ------- | ------------------------------------------------------------------------------------------------------------------- |
| `pr`    | `approved`, `ci_failed`, `conflict`, `merged`, `closed`, `released`, `review_requested`, `changes_requested`        |
| `issue` | `issue_assigned`, `issue_closed`                                                                                    |
| `alert` | `opened`, `fixed`, `dismissed`, with `alert_type` (`dependabot`, `code_scanning`, `secret_scanning`) and `severity` |

Every new line becomes a `signal` event, whether it matched an item or
not. A signal holds the source (`github`), the line's key, kind, event,
repository and number, the client, an address built from the repository
and number, the ids of the items it matched, and for an alert its type and
severity. It holds no text anyone wrote on GitHub, and plays no sound.
The reader also derives one signal of its own: `checks_passed`, when a pull
request's checks turn to `SUCCESS` between two reads of `registry.json`.
A pull request seen for the first time gives none, so a fresh start does
not flood the log. gh-events writes no `opened` line for an alert that was
already open when it first read the repository, so with the dispatcher on,
the reader records each open alert in `registry.json` once as a `swept`
signal, unless an `opened` line was read for it.

Each new line that matches an item also becomes an `external` event from
GitHub about that item, such as "Pull request #148: checks failed" or
"Issue #391 closed". gh-events rotates the log to
`events.<YYYYMMDDTHHMMSSZ>.jsonl`; the reader finds the file it was
reading by its stored inode under that name, finishes it, then reads every
later rotated file in name order before the new `events.jsonl`. The text
holds only the event and the number. A line's events reach the open views
only after the transaction that stores them commits. The event goes
through the same path as `POST /api/events`, so it
reaches the log, the item's log column, the animation and the sound. The
reader follows the file by inode and byte offset, reads only whole lines,
and reads a new file from the start. It keeps the cursor and the keys of
the last 5,000 lines in SQLite, so a restart neither replays a line nor
skips one. When older keys are removed, the last finished state of each
pull request and issue they named moves to `github_finished` in the same
transaction, so a merged pull request still shows as merged after a
restart.

`GET /api/health` reports `github` as counts only: `source` (`gh-events` or
`none`), `ok`, `stale` (the registry is older than three poll intervals),
`error`, `items`, `matched`, `unmatched`, `unknownClients`, `skipped`,
`signals`, `eventsApplied`, `eventsUnmatched`, `eventsSkipped`,
`eventsRefused` and `lastEventAt`. It never names a repository or a number.

### Pull Request Cards

A pull request reference in text the console shows, such as
`halcyon-labs/yard-api#12` or `yard-api#12`, becomes a link with a dashed
underline. A hover, keyboard focus or a first tap shows a card: the state
(open, draft, merged or closed), the title, who opened it, who reviews it,
and how its checks stand, naming each check that failed. A click, or a
second tap, opens the pull request on GitHub.

The server reads GitHub, so no page holds a token and the console served
from the server works the same as the one in Claude:

- `GET /api/pull-requests?reference=` answers `{found: true, card}` or
  `{found: false, reason}`. The dashboard host's `pull_request` tool passes
  the reference on, and the console calls that tool, wherever it runs.
- A reference with its owner is read as written. One without is looked for
  in every owner gh-events' configuration names, and links only when
  exactly one of them has that repository. Otherwise it stays plain text.
- Each owner is read as the account gh-events reads it with: the server
  runs `gh auth token --user <login>` and passes the token to that one
  command only. A token is kept in memory for five minutes and never logged.
- Answers are kept for a minute, and a failure to reach GitHub for ten
  seconds. The console keeps its own answers for the same times.

The parser (`PullRequestMentions`) and the answer's shape
(`PullRequestLookup`) are in `@atlas/core`, so the server, the host and the
console read one reference the same way.

| Setting                      | What it does                                                         |
| ---------------------------- | -------------------------------------------------------------------- |
| `ATLAS_PULL_REQUESTS`        | `off` turns the cards off; they are on whenever GitHub state is      |
| `ATLAS_GITHUB_COMMAND`       | The GitHub command line; else Homebrew's `gh`, else `gh` on the PATH |
| `ATLAS_GITHUB_ACCOUNTS_FILE` | gh-events' configuration; `~/.config/gh-events/config.json` if unset |

### The Dispatcher

The dispatcher acts on each new signal. Its GitHub rules run whenever
GitHub state is on, and its rule on idle agents whenever live agent status
is on, unless `ATLAS_DISPATCHER=off`. Each rule has a mode: `off` decides
nothing, `dry` records what it would do and does nothing, `on` does it.

| Rule                   | On                                               | Act                                                                                                   | Default |
| ---------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ------- |
| `merge-approved`       | `approved` or `checks_passed`                    | Merge a pull request the registry shows open, approved, green and not conflicting                     | `dry`   |
| `fix-failed-checks`    | `ci_failed` on a pull request the account opened | Delegate a fix                                                                                        | `on`    |
| `alert-by-severity`    | `opened` or `swept` alert                        | Critical or high: delegate and ask you. Medium: delegate, or the digest when `swept`. Low: the digest | `on`    |
| `nudge-idle-with-work` | An agent idle with open work (below)             | Idle session: wake it through Commander. Gone session: ask you to restart it with `cc-restart`        | `dry`   |

The contract does not say who opened a pull request, so the dispatcher
counts one as opened by the account unless a `review_requested` line was
read for it. A secret scanning alert has no severity and counts as high; any other
alert without one counts as medium. `review_requested`,
`changes_requested` and the other events are signals with no rule yet.

Every outcome is a `dispatch` event linked to its signal by `signalKey`:
the rule, the mode, the outcome (`merge`, `delegate`, `digest`, `skip` or
`fail`), whether it needs you, and for a delegation the task's id and
whether an agent was woken. A rule that applies but whose conditions do not
hold records a `skip` with the reason. A signal older than `maxAgeHours`
(24) is recorded and not acted on.

- **One decision per signal.** The decision row is written to SQLite
  before the act, so a line read twice, or a restart in the middle of an
  act, never acts twice.
- **No second delegation while the first is open.** A pull request or an
  alert keeps the id of the task it was given; while that task is not done
  or dropped, a new signal about it records a `skip`.
- **Delegating** adds a task through the tasks MCP server's HTTP endpoint
  (`task_add`): the client from the signal, a title naming the repository
  and the pull request or alert, the tags `from-signal` and `github`, the
  tracker link, and for a pull request its `pullRequests`, so gh-events
  moves the task along when the pull request merges. A task that needs you
  is blocked on "You", which puts it on the Waiting on you list. Then
  Commander is asked to start an agent on it: `POST /requests` on the
  Commander bridge with `action: execute` and `ref: db:<task id>`, the
  shape the dashboard sends. The request id comes from the signal key, so
  asking twice is one request.
- **Merging** runs `gh pr merge --match-head-commit <sha>` with the
  repository's merge method, so GitHub refuses the merge if the head moved.
  The command line must be signed in as an account that may merge.
- Without a tasks API, a delegation is recorded as `dry`. Without
  Commander, the task is added and no agent is woken.

`nudge-idle-with-work` acts on the agents the idle watcher
(`idle-with-work.ts`) flags, not on GitHub signals. Its decisions are
`dispatch` events with the agent's id, its open task ids, and the outcome:

| Session | `dry`                                           | `on`                                                                                                                                                                                                                 |
| ------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Idle    | Records "Would wake the session", wakes nothing | `POST /requests` on the Commander bridge with `action: execute`, `ref: db:<task id>` of the earliest open claim, and the title "Continue <task>: your session has been idle with it open". Outcome `wake`, or `fail` |
| Gone    | Records the ask, not on your list               | Outcome `ask`, needs you, with `command: cc-restart <agent name>`. Atlas never restarts a session                                                                                                                    |

An agent is nudged at most once per `cooldownMinutes`, in either mode. The
time of the last nudge is written to the `idle_with_work` table before the
act, so a restart of Atlas never nudges twice. Without Commander, a wake is
recorded as `dry`.

The rules are pure functions in `dispatcher-rules.ts`; the task database,
Commander and the merge are interfaces in `dispatcher.ts`, so the rules and
the runner are tested without a network.

| Setting                         | What it does                                                                   |
| ------------------------------- | ------------------------------------------------------------------------------ |
| `ATLAS_DISPATCHER`              | `off` turns the dispatcher off                                                 |
| `ATLAS_DISPATCHER_FILE`         | A JSON file outside the repository with the rules' modes and the merge methods |
| `ATLAS_TASKS_API_URL`           | The tasks MCP server's HTTP endpoint                                           |
| `ATLAS_TASKS_API_TOKEN_COMMAND` | A command that prints its token, such as a Keychain lookup                     |
| `ATLAS_COMMANDER_URL`           | The Commander bridge's address                                                 |
| `ATLAS_COMMANDER_TOKEN_COMMAND` | A command that prints the bridge's token                                       |
| `ATLAS_GITHUB_COMMAND`          | The GitHub command line, `gh` unless set                                       |

The dispatcher file sets only what it names; the rest keeps its default.
Merge methods are `squash`, `merge` or `rebase`, by `owner/name`, then by
`owner`, then `default`. `idleWithWork` holds the idle rule's thresholds,
in minutes:

| Key               | What it sets                                        | Default |
| ----------------- | --------------------------------------------------- | ------- |
| `idleMinutes`     | A live session idle longer than this counts as idle | 20      |
| `goneMinutes`     | No live session for longer than this counts as gone | 10      |
| `cooldownMinutes` | At most one nudge per agent in this many minutes    | 60      |

```json
{
  "rules": {
    "merge-approved": "dry",
    "fix-failed-checks": "on",
    "alert-by-severity": "on",
    "nudge-idle-with-work": "dry"
  },
  "mergeMethods": {
    "default": "squash",
    "example-org": "rebase",
    "example-org/ledger": "merge"
  },
  "maxAgeHours": 24,
  "sweepOpenAlerts": true,
  "by": "atlas-dispatcher",
  "idleWithWork": {
    "idleMinutes": 20,
    "goneMinutes": 10,
    "cooldownMinutes": 60
  }
}
```

`GET /api/digest` lists agents' open questions first, oldest first, as
`kind: "question"` (see [Agents' Questions](#agents-questions)). Then the
agents idle with open work, longest first, as `kind: "idle-with-work"` with the agent, `session`, `since`,
`minutes`, `taskIds` and a reason naming the first task. Then the alerts
left for a digest, newest first, as `kind: "alert"`.

Tokens are read by their commands when a call needs one, and are never
logged or kept in an error. The log holds counts and failure names only.

### Live Agent Status

Atlas can set agents' statuses from the Claude Code sessions running on
the Mac mini. `ATLAS_SESSIONS_DIR` names the folder where Claude Code keeps
one `<pid>.json` file per live session, usually `~/.claude/sessions`.
Without the variable, the server behaves as before.

| Variable                      | What it sets                                                                                                           | Default |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------- |
| `ATLAS_SESSIONS_DIR`          | The folder of session files; turns the reader on                                                                       | Off     |
| `ATLAS_CLAUDE_ACCOUNTS_FILE`  | One Claude Code folder per account, and the account-switch rule; turns the reader on and replaces `ATLAS_SESSIONS_DIR` | Off     |
| `ATLAS_SESSIONS_POLL_SECONDS` | Seconds between reads                                                                                                  | 5       |
| `ATLAS_SESSIONS_FORGET_HOURS` | Hours a docked agent stays after its session ends                                                                      | 24      |

The session files are Claude Code's internal state, not a documented
interface, and their shape can change in any release. Atlas keeps only
`pid`, `name`, `status`, `sessionId`, `statusUpdatedAt`, `entrypoint`,
`cwd` and `startedAt`, and drops every other field when it parses a file.
The working folder is used only to find the session's transcript and to
restart it; it is never logged, reported or sent. A file that is half written or has another shape is skipped for
that poll. A file can outlive its process, so a session counts only while
its process answers signal 0. Key and socket files beside them are ignored.

A session matches an agent when its name equals the agent's id or name,
without regard to case, or starts with the id or name followed by `-`: roster
agent "Example" is session `example-69`. An exact match beats a prefix, and
a longer prefix beats a shorter one. A session that matches two agents
equally well is ambiguous: it is counted and changes nothing. When several
live sessions match one agent, the most active speaks for it (busy, then
waiting, then limited, then idle), then the one whose status changed last.

| Session                  | Agent status | Note                                              |
| ------------------------ | ------------ | ------------------------------------------------- |
| `busy`                   | running      | "Session busy"                                    |
| `waiting`                | waiting      | "Session waiting on you"                          |
| Limited (see below)      | blocked      | "Weekly usage limit reached, resets 25 Oct 18:00" |
| `idle`                   | idle         | "Session idle"                                    |
| None, after one was seen | idle         | "Session offline"                                 |

A status changes only when the session's state changes, and then only
when the agent's status differs (or, going offline, its note). It goes
through the same path as `POST /api/events`, as a `status-change` event,
so the log, the animation, the sound and the stream follow. A status an
agent reports through `report_status` stays until its session's state next
changes. An agent no session has ever matched keeps its stored status.
Claims still decide what an agent works on.

A live session that matches no agent is docked at home: Atlas adds an agent
for it to the home client's first group, with the id `session-<name>`
(made unique with `-2`, `-3`), the session's name, this machine's host
name, reach `local`, the first account, and the note "Not in the roster".
When its session ends it goes offline, and after `ATLAS_SESSIONS_FORGET_HOURS`
offline it is removed. Once its name matches a roster agent, the docked
agent is removed and the roster agent follows the session. Adding or
removing a docked agent sends `event: refresh` on the stream. Without a home
group or an account, nothing is docked and health says why.

Which agents follow a session, and each session's last state, are kept in
the `session_agents` table, so a restart still knows to set an agent
offline whose session ended while the server was down.

`GET /api/health` reports `sessions` as counts only: `source` (`files` or
`none`), `ok`, `files`, `live`, `matched`, `unknownDocked`, `ambiguous`,
`limited`, `skipped`, `lastReadAt` and `error`. It never names a session. `ok` is false
when the folder cannot be read, or when it holds session files and none of
them has the expected shape, which is how a change in Claude Code's format
shows. While `ok` is false, no agent is changed.

The reader sees only the machine Atlas runs on. On other machines the
collector (`apps/collector`) reads the same files and reports through MCP.

#### Waiting on a To Do List, from Herdr

A session that ends its turn with a To do list or a Decide table waits on
the owner, even though Claude Code reports it as idle. When the server has a
dashboard command (`ATLAS_DASHBOARD_MCP_COMMAND`), it reads Herdr's
terminals through the dashboard host's `herdr_agents` tool every 30
seconds. Herdr on the Mac mini lists the terminals of every machine it
links, so this works for sessions on machines Atlas cannot read session
files from.

- A terminal joins its agent by the same rule the console uses: the Herdr
  space's name, else its tab's name on the same machine.
- A terminal that is done and whose last message has a To do list or a
  Decide table sets its agent to `waiting` with a fixed note, such as
  "Waiting on you: 2 items in its To do list". The items' words never
  reach the database.
- When nothing holds any more, the agent goes to `running` if one of its
  terminals is working, else `idle`, but only while it still carries one
  of these notes. A status another source set is left alone.
- A change is recorded only when what the reader found for an agent
  changes, so it never fights another source between polls. A hold on a
  machine that does not answer is kept until it answers.
- A failed or slow read changes nothing. `GET /api/health` shows it under
  `herdr`, with the number of agents holding.

A terminal blocked on a question or a permission prompt is left to the
session files and the plugin.

#### Usage Limits

A session that hits a subscription usage limit stops, and its session file
still says `idle`. Only its transcript says why: Claude Code writes a
synthetic assistant line instead of a reply, with `isApiErrorMessage`,
`error: "rate_limit"`, `quotaLimits.status: "rejected"`, the limit's kind in
`quotaLimits.rateLimitType` (`five_hour` or `seven_day`) and its reset time
in `quotaLimits.resetsAt` (Unix seconds). Since 2.1.295 it also writes
`apiError: "usage_limit_reached"`. The reader reads the end of each live
session's transcript, `<projects>/<cwd with / and . as ->/<sessionId>.jsonl`,
with `@atlas/collector`, and keeps the kind (`session`, `weekly` or `other`)
and the times. The message text is never read.

- A limit puts the session in the `limited` state until a later reply, or
  until the reset time passes. Its agent shows `blocked` with a fixed note.
- A limit hit before the process started is ignored. It belongs to an
  earlier run, such as the same conversation under another account.
- Entering the state records one `signal` event: source `claude`, kind
  `usage-limit`, event `limit_reached`, the agent, the account, the limit's
  kind and reset time, and the note as `text`. Its key is
  `claude:usage-limit:<session id>:<when the limit was hit>`.

With `ATLAS_SESSIONS_DIR` the transcripts are read from the sibling
`projects/` folder. With the accounts file, each account's folder is read:
its `sessions/` and its `projects/`, and a session belongs to the account
whose folder holds its file.

#### Accounts and the Account-Switch Rule

Each Claude Code account gets its own configuration folder, chosen by
`CLAUDE_CONFIG_DIR`. On macOS the login is kept in the Keychain under a
name derived from the folder's path, so each folder signs in on its own.
When the folders share `projects/` (by a symbolic link), `claude --resume
<id>` in one folder continues a conversation started in the other.

The account-switch rule restarts a limited session under another account.
It is `off` unless the accounts file switches it on: `dry` records what it
would do, `on` does it. On each usage-limit signal it decides once, by the
signal's key, and records an `account-switch` event linked to the signal:

| Outcome  | When                                                                                                      | Needs you |
| -------- | --------------------------------------------------------------------------------------------------------- | --------- |
| `switch` | Another account in the file has no limit that still holds                                                 | No        |
| `skip`   | Every other account is limited                                                                            | Yes       |
| `skip`   | The session has no id or folder to resume it by                                                           | Yes       |
| `skip`   | The session's account is not in the file, or the limit is older than `maxAgeMinutes` (30) when it is seen | No        |
| `fail`   | The launcher did not succeed                                                                              | Yes       |

Atlas keeps each account's newest limit in `account_limits`, whatever the
mode, so it never moves a session onto an account that is limited while no
session runs on it. A limit without a reset time counts for five hours.

Atlas does not stop or start Claude Code itself. In mode `on` it runs the
launcher command from the file, with no shell:

```bash
<launcher> --name <session name> --session-id <id> --cwd <folder> --config-directory <account folder> --pid <old pid>
```

The launcher must stop the old process (or its terminal session), start
`claude --resume <id> --name <session name>` with
`CLAUDE_CONFIG_DIR=<account folder>` in `<folder>`, exit 0 only once the
new process runs, and exit with another code otherwise. Atlas reads only
the exit code. Without a launcher, a switch is recorded as `dry`.

The accounts file stays outside the repository:

```json
{
  "accounts": [
    { "name": "ultra-a", "directory": "~/.claude-ultra-a" },
    { "name": "ultra-b", "directory": "~/.claude-ultra-b" }
  ],
  "switch": "off",
  "launcher": ["/usr/local/bin/claude-session-switch"],
  "maxAgeMinutes": 30
}
```

Account names are lower-case identifiers; they appear in events, so use
invented names, not an address.

#### Setting Up Two Accounts

1. Register each account with
   [`claude-accounts`](workflow/claude-accounts.md), in a terminal on the
   machine. It creates the account's folder and links what the accounts
   share from `~/.claude` (`projects/`, needed for resume, `settings.json`,
   `CLAUDE.md` and the files it imports, `plugins/`, `skills/`, `rules/`,
   `hooks/` and more). It keeps `sessions/` per folder, because the folder
   a session file is in is how Atlas knows its account, and `.claude.json`,
   because each login writes its own account into it. It signs the folder
   in, checks the address and that no other folder is on the same account,
   copies the user-scope MCP servers, and writes the accounts file with
   `"switch": "off"`.

   ```bash
   claude-accounts add ultra-a --email you@example.com
   claude-accounts add ultra-b --email you+b@example.com
   claude-accounts status
   ```

2. Set `ATLAS_CLAUDE_ACCOUNTS_FILE` to the accounts file's path in the
   server's environment, and restart the server. Atlas now shows limits and
   records `account-switch` decisions as nothing.
3. Start each session with its account's folder:
   `CLAUDE_CONFIG_DIR=~/.claude-ultra-a claude --name <name> …`.
4. To switch the rule on, set `"switch": "dry"`, check the decisions in the
   log, then set `"switch": "on"` with a `launcher`, and restart the server.

Not verified yet: that a conversation resumed under a second, different
account carries on as it did (the test used two folders signed in to one
account), and whether a session started with `--remote-control` keeps the
same Remote Control link after the restart. Tools that read
`~/.claude/sessions` directly see only the sessions of that folder.

### Design

- **Database:** SQLite in WAL mode with Drizzle for schema and migrations.
  Only the server process opens the file; agents go through MCP.
- **MCP tools still to come:** `ask_question` and `link`. Claiming and the
  task tools (`task_add`, `task_update`, `task_complete`) belong to the task
  database's tasks server, not to Atlas.
- **Network:** Tailscale Serve on the tailnet only, with Funnel off. Nothing
  reaches the server from outside the tailnet. People are identified by
  Tailscale's identity headers; agents as below.

### Who May Connect

Agents reach the database only through MCP, then the API, over the tailnet.
Each machine proves who it is twice, and no password is shared between
machines.

| Layer          | What it checks                                                                                                                                     |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tailscale node | The server asks the local Tailscale daemon which node owns the caller's address, as `tailscale whois` does, and reads its stable id                |
| Machine token  | Atlas issues one token for each machine, bound to that node's stable id and scoped to the clients the machine may see. Issuing it again rotates it |

A token copied to another machine fails, because its node does not match.
Only a SHA-256 hash of each token is stored. A wrong, revoked or misplaced
token is refused with a 401, never treated as anonymous, so a broken setup
fails where it can be seen. Behind Serve, the caller's node comes from the
`X-Forwarded-For` address, which is trusted only on a loopback connection.

| Caller                                        | `/api/*`        | `/mcp`                       |
| --------------------------------------------- | --------------- | ---------------------------- |
| A person, through Serve's identity            | Yes             | No                           |
| A machine that may see every client           | Yes             | Yes                          |
| A machine scoped to some clients              | No: it uses MCP | Yes, filtered to its clients |
| Anyone else, while tokens are optional        | Yes             | Yes                          |
| Anyone else, with `ATLAS_REQUIRE_TOKENS=true` | No              | No                           |

`GET /api/health` is always open. Tokens are optional until
`ATLAS_REQUIRE_TOKENS=true`, so every machine can get its token before
anything is refused. Scheduled rotation is not built yet.

Tokens are issued on the Mac mini, against the server's database:

```bash
bun apps/server/src/machine-tokens.ts issue <machine> --node <tailnet name> --clients <client ids, or *>
bun apps/server/src/machine-tokens.ts list
bun apps/server/src/machine-tokens.ts revoke <machine>
```

`issue` prints the token once. On the machine, keep it in the Keychain and
let Claude Code read it with a `headersHelper`, so the token is never written
into a settings file:

```json
{
  "mcpServers": {
    "atlas": {
      "type": "http",
      "url": "https://<server>.<tailnet>.ts.net/mcp",
      "headersHelper": "printf '{\"Authorization\":\"Bearer %s\"}' \"$(security find-generic-password -s atlas-token -w)\""
    }
  }
}
```

Claude Code runs the helper again after a 401, so a rotated token is picked
up without a restart. A session started over SSH may find the Keychain
locked; that machine needs another place for its token.
Every agent on a machine names itself in `report_status`, so the map still
shows each agent apart.

#### A Machine That Is Not on the Tailnet

A machine on the same local network can reach `/mcp` at a second address.
It is off until all three settings are there:

| Setting                   | What it holds                                         |
| ------------------------- | ----------------------------------------------------- |
| `ATLAS_LOCAL_ADDRESS`     | The server's private address and a port, with a colon |
| `ATLAS_LOCAL_CERTIFICATE` | The certificate's file, in PEM                        |
| `ATLAS_LOCAL_KEY`         | Its private key's file, in PEM                        |

The local network does not say who is calling, so this address gives less
than the tailnet does. It serves `/mcp` and nothing else, always over TLS. A
caller needs a token issued for its own address and for named clients. A
token for every client is refused, and so is a person's sign-in. The
token works at this address only, not at the main one. If the address cannot
open, the server logs why, runs on without it and tries again every minute.

```bash
bun apps/server/src/machine-tokens.ts issue <machine> --node local:<address> --clients <client ids>
```

An address is weaker proof than a Tailscale node, because another device can
take it. Give the machine a fixed address in the router, and revoke its
token when the machine leaves. On the machine, `NODE_EXTRA_CA_CERTS` lets
Claude Code trust a certificate that you made yourself.

Cloud sessions are never on the tailnet and never connect. They have never
had access to the dashboard either.

`tailscale whois` was checked on Tailscale 1.104.1: it returns the node's
stable id, name, key and key expiry, and the user.

What the server sees of the caller was checked on Tailscale 1.102.4 on the
Mac mini, with a Bun server that echoed its remote address and headers:

| Setup                                            | Remote address      | Caller's tailnet address                                  |
| ------------------------------------------------ | ------------------- | --------------------------------------------------------- |
| Behind `tailscale serve`, listening on 127.0.0.1 | 127.0.0.1           | In `X-Forwarded-For`, with the `Tailscale-User-*` headers |
| Listening on the tailnet address directly        | The tailnet address | The remote address itself                                 |

Serve replaced a forged `X-Forwarded-For` and a forged
`Tailscale-User-Login` with its own values, and `tailscale whois` resolved
the forwarded address to the calling node's stable id. Two limits remain.
The caller in this test was the Mac mini itself, not a second machine. And
behind Serve, any process on the Mac mini can connect to 127.0.0.1 and set
`X-Forwarded-For` itself, so the forwarded address is only as trustworthy
as the processes on that host.

### Versions

The `atlas` plugin comes from the `ai-toolkit` marketplace with automatic
updates on, which is a setting on each machine. Over MCP, a session takes
its tool definitions from the server when it connects, so the tools cannot
fall behind the server; only the skill text can. A long-running session
keeps its skills until it restarts, so the server accepts the previous
tool version for one release and rejects anything older with a message
that says to restart the session.

- **Secrets:** the macOS Keychain. Never in the repository, never in the
  database.
- **Host:** a Mac mini with sleep off, restart after power failure, services
  under launchd, and FileVault on.

### Backups

[`apps/backup`](../apps/backup/README.md) backs up both databases. `launchd`
starts it every hour on the Mac mini.

| Layer  | How                                                                                                                     | Kept                                              |
| ------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Hourly | `VACUUM INTO` for Atlas and `pg_dump` for the task database, on the local disk, checked before they count as a copy     | 48 hours, then the newest of each day for 30 days |
| Daily  | The same copy, encrypted with `age`, in a synced folder such as iCloud Drive                                            | 30 days, then the first of each month for a year  |
| Weekly | The newest encrypted copy is opened and restored, the task database in a container of its own, and the rows are counted | The result, in `status.json`                      |

A backup that has never been restored does not count.

At most one hour of changes is lost when a database breaks, and at most one
day when the whole machine is lost. Streaming every change off the machine
with Litestream would shorten that, and needs a storage account.

`GET /api/health` gives the times of the last good copy, off-site copy and
restore test under `backup`, when `ATLAS_BACKUP_STATUS_FILE` names the job's
`status.json`. `ok` turns false when a step failed, or when the last copy is
over 3 hours old, the last off-site copy over 36 hours, or the last restore
test over 8 days.

## Where Each View Runs

| Where                  | Built from                              | Reaches the data through                                         |
| ---------------------- | --------------------------------------- | ---------------------------------------------------------------- |
| iPhone and Mac browser | `apps/web`, a PWA                       | The API over the tailnet                                         |
| Claude desktop sidebar | `apps/artifact`, a one-file build       | A local MCP server on the MacBook, then the API over the tailnet |
| Claude Code plugin     | `apps/plugin`                           | The MCP endpoint, from hooks; the still SVG map comes later      |
| Sidebar as a web page  | `apps/sidebar`, the same one-file build | The Atlas server at `/sidebar`, over the tailnet                 |

**Can the Claude Artifact talk to the database?** On the Mac, yes: the
desktop app lets an artifact call a local MCP server, which forwards to the
API. In claude.ai on the web the artifact shows stored copies, because the
page's content security policy blocks a call to any other host, on a
tailnet or not. The console then shows a link named "Live view" to the
address in `liveView` of `sidebar.config.json`, which opens the console the
server serves. In the iPhone Claude app, no: local MCP servers are not available
there, and Claude's own servers cannot reach a tailnet. The phone uses the
web app over Tailscale instead.

### The Sidebar as a Web Page

The Atlas server serves the built sidebar at `/sidebar`, for a browser or
another app's web view, including in a frame. The page has no
`window.claude`, so the runtime (`packages/runtime/src/server.ts`) talks to
the server it came from. The server marks the page with
`<meta name="atlas-runtime" content="server">`; the artifact and the VS Code
view never carry the mark and keep their own runtime.

| What the sidebar uses         | In the web page                                                                     |
| ----------------------------- | ----------------------------------------------------------------------------------- |
| `host:dashboard` tools        | `POST /api/host/dashboard/<tool>`, forwarded to the dashboard MCP server over stdio |
| Stored documents              | `/api/sidebar/doc?path=`, in SQLite; the event stream says when one changes         |
| Monday, GitHub, Microsoft 365 | `POST /api/connectors/<name>/<tool>`, when the server has connectors on             |
| claude.ai connectors          | Not reached. The Google calendar and the phone inbox are hidden                     |
| The link to the live view     | Left out, because this page is the live view                                        |

Only the tools the sidebar calls are forwarded (`dashboardTools` in
`apps/server/src/dashboard-host.ts`). The page and its routes sit behind the
same caller check as the rest of the API. Stored documents here are the
server's own, separate from the artifact's store.

Four reads are slow, because they ask GitHub, other machines or the whole
task database. The server keeps one answer of each and gives it to every
page for a short time: `worklist` 10 seconds, `waiting_on_you` and
`host_stats` 30 seconds, `release_status` 5 minutes. Pages that ask at the
same moment share one call, and any tool that writes drops the kept answers
(`apps/server/src/dashboard-cache.ts`).

The sidebar asks for `waiting_on_you` every minute while any ask is open
and every five minutes while nothing waits. An answer or a dismiss that
goes out makes every open page ask again at once
(`apps/sidebar/src/waiting-refresh.ts`).

| Variable                      | What it sets                                                                                   | Default |
| ----------------------------- | ---------------------------------------------------------------------------------------------- | ------- |
| `ATLAS_SIDEBAR_FILE`          | The built page, `apps/sidebar/dist/index.html` built with this machine's `sidebar.config.json` | Off     |
| `ATLAS_CONNECTORS`            | `true` signs in to other services from this server                                             | Off     |
| `ATLAS_DASHBOARD_MCP_COMMAND` | The command that starts the dashboard MCP server, quoted where a path holds spaces             | Off     |

Both pages open without the server. A service worker (`/offline.js`, from
`apps/server/src/offline`) keeps the last good answer of each page and each
stored document in the browser, and gives it when the server fails or takes
over 4 seconds. The server's answer always comes first. Tool calls and
writes are never kept, so a panel shows its stored copy and says the server
does not answer. When the server refuses a page or a stored document with a
401 or 403, every copy in that browser is deleted. A refused tool call or
write does not pass through the worker and deletes nothing by itself.

The Atlas extension for VS Code shows `/console` in a frame, so an editor
needs nothing from the vault and no server of its own. VS Code lets no framed
page open a window, so the console hands each link to the extension
(`apps/sidebar/src/console/editor-frame.ts`). The extension names the open
repository's client in the address, as `/console#client=halcyon`.

Without `ATLAS_SIDEBAR_FILE`, `/sidebar` is not found. Without
`ATLAS_DASHBOARD_MCP_COMMAND`, every tool call answers
`server_not_connected`, and the panels show their stored copies, as they do
in the artifact when the local server is not connected.

The dashboard MCP server is [`apps/dashboard-host`](../apps/dashboard-host/README.md),
a TypeScript host on Bun. Its tools are a library,
`DashboardHost` in `packages/dashboard-host-adapters`, built from settings
with no state outside the object, so this server can serve them in its own
process later instead of starting a second one.
Its configuration folder reaches it only through the command, because the
process gets the MCP SDK's default environment. The README shows the command.

A Claude Code plugin pane can only draw Claude's own elements (boxes, text,
buttons, SVG). It cannot run the animated canvas, which is why
`@atlas/worlds` also renders a still SVG map.

### Signing In to Other Services

With `ATLAS_CONNECTORS=true` the server signs in to services itself, so a
panel needs no claude.ai connector on the reader's device. A person sets
each sign-in under Connections in the console's Settings.

| Service       | What it signs in with                                        | What reads it                                         |
| ------------- | ------------------------------------------------------------ | ----------------------------------------------------- |
| monday.com    | A personal API token                                         | The Monday panel, through the server                  |
| Jira          | Site, account and API token, kept in 1Password               | The dashboard host's Refresh, on the server's own Mac |
| GitHub        | An app's client ID and private key, for each of two accounts | The GitHub issues panel, through the server           |
| Microsoft 365 | Tenant ID and client ID of an Entra app, then a code         | The Outlook calendar, through the server              |

- **A sign-in goes in and never comes out.** The server tries the values,
  keeps them in the macOS Keychain (`@atlas/keychain`) when they work, and
  afterwards says only that the service is connected.
- **Only a person may change one.** The request needs Serve's identity and
  must come from the server's own page. A machine's token is refused.
- **Jira's API token is kept in 1Password, not typed into Settings.** The
  token is the `api_key` field of the item `Atlassian` in the `Agents`
  vault. The site (`https://<name>.atlassian.net`) and the account email
  are in `~/Library/Application Support/Atlas/jira-account.json` on the
  Mac, as `{"site": "...", "email": "..."}`, and never in the repository.
  The server and the Refresh read the token at run time through the
  agents' service account, whose token is in
  `~/.config/op/atlas-agents.token` and goes to `op` in its environment.
  Nothing read is written to a file or a log, and Settings only shows
  whether the sign-in is there.
- **Jira falls back to `jira.json`** on a Mac without the item or the account file.
- **A failure is told in the server's words,** because a service's own
  message can repeat what it was sent.

GitHub is read as a GitHub App of the person's own, which sees only the
organisations it is installed on. Each account has its own app, and a call
goes to the one installed on the repository's owner. The server makes a
one-hour token for that owner from the private key, and keeps it in memory.
An app is not a person, so Settings also asks for the GitHub user name that
marks an issue as the reader's own.

Microsoft 365 is read through an Entra app of the person's own, a public
client with the delegated permission `Calendars.Read`. Settings shows a short
code to type on Microsoft's own page, so Atlas never sees a password. The
server keeps the refresh token, saves the new one each time Microsoft renews
it, and can read the calendar of that one account and nothing else.

The code is in `apps/server/src/connectors`, with the routes described in
`connector-routes.ts`.

### Working an Item in the Full View

The full view opens on the whole map with home in the middle, and a click
on empty space returns there. One record is selected at a time, from the
map, the needs-you list or a link. The HUD (heads-up display, the panel in
the bottom-right corner) holds it: a needs-you entry opens in place in the
list, and any other record shows in a Selected section above the list. The
record keeps its buttons (Answer, Dispatch, Ask status and the rest) and
adds Details. The map flies to the record, and to the work a question
blocks, in the space left clear by the log and the HUD.

The log is a column down the left, from under the top bar to the bottom
margin, opposite the HUD and as wide. It is always open and scrolls
inside. On load the web app reads the latest 200 events up to the
dataset's sequence from `GET /api/events`, so the log starts full; the
stream adds each new one. With nothing selected it shows every event,
newest first. With a record selected it narrows to that record and names
it at the top, and All events widens it again without losing the
selection. For a backlog item it merges, newest first:

- the item log from `GET /api/items/<id>/log`, read when the item is
  selected and again when a `refresh` reloads the dataset, and
- the map events about the item: an outside event that names it, a launch
  that works it, a status change or a message from an agent working it at
  the time, a vessel working it coming back, and a question answered that
  blocked it.

Every line shows its time, who it came from and the text, and map events
keep the world's wording. The log keeps the last 24 hours, for every
event and for a selected record alike, and stamps each line with the time
of day alone (`15:55:50`), never a date. For an agent or a question the log shows the
events about that record the same way. Events read on load are described
against the dataset as loaded, so a status change among them names the
agent's status now, not the one before the change. On a phone the log
stays a short box along the bottom with the latest line.

Details opens a blue glass pane over the map, between the log and the HUD,
with every field of the record, its development tracking, its history, the
records it links to and its details document when one has been imported.
The sections sit in columns that fill the pane: the fields, then Tracking,
then History and Links. They fall to two columns and then one as the pane
narrows, and are always one on a phone. Tracking shows the issue, the
branch (and its worktree) and the pull request, each state as a word in a
label marked in its status colour; links to GitHub open in a new tab. The
HUD shows the pull request on one line: number, state and checks. Escape closes the pane,
then clears the selection, then returns to the compact view. On a phone,
where the HUD has no room, the selected record is a sheet along the bottom
and the pane fills the width above it.
