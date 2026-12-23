# Atlas

<img src="docs/images/atlas-banner.jpg" width="100%" alt="Atlas. All your agents. One map. You only get the questions that need a human. Behind the words, an AI-generated picture: a stone Titan kneels on the edge of a planet and holds up a glass sphere of orbits and lights, while a small person stands on a hill and looks up at it.">

In Greek mythology, Atlas is a Titan. He fought on the Titans' side against
Zeus, and his punishment was to hold up the heavens for ever.

This Atlas carries a different sky. Inside the sphere are your AI agents,
each in its own orbit, working for its own client. Atlas keeps them in place.
It knows who is doing what, passes messages between them, and brings you only
the questions that need a human. You look up and see one sky, not twenty
windows.

## The Map

[![The Atlas console on the Map, with invented clients: the star systems of Larchwood Studio and Meridian Bank, a large planet for a workstream, the Invoices agent's ship working on the task Send October invoices, drawn as a rock, the Tracker sync ship at another rock, the Fleet list with each agent's status and Follow and Open agent buttons, and the level card showing level 3, 340 of 500 XP, a two-day streak and today's 14 XP, 5 ore and 1 task done](docs/images/console-star-map.jpg)](https://lekman.github.io/atlas/?path=/story/pages-console-on-the-map--star-map)

The Map is the first section in the console's menu, and Settings can hide it.
The picture is the console drawing invented clients. It opens its live
story, which needs a browser with WebGL.

## Why a Game

A list of forty tasks across five clients reads as a wall. A map shows at a
glance where the work is, which agents are on it, and which of them wait on
you. Finishing work also shows: it adds to a score that you can see grow.

| On the map               | Stands for                                                                       |
| ------------------------ | -------------------------------------------------------------------------------- |
| A star system            | A client                                                                         |
| A planet                 | One of the client's workstreams                                                  |
| A rock                   | A task, beside its workstream's planet, or in the client's belt when it has none |
| A ship                   | An agent; its hull shows what kind of worker it is                               |
| A small craft            | A subagent, launched beside its parent ship and gone when it returns             |
| A beam between ships     | A message between agents                                                         |
| A ship's colour and ring | Its status, in the same colours as the rest of the console                       |
| Ore                      | The effort points of finished tasks: XS 1, S 2, M 3, L 5, XL 8                   |
| XP and level             | The value points of finished tasks, which raise your level as the pilot          |
| A streak                 | Working days in a row with a task done, for you and for each client              |

A ship moves when something happens: a status change sends it to work, home
or to its star, and an event from GitHub or another system lands
on the task it names. The score counts finished tasks only, and no money.
How it is counted is in [The Star Map's Stats](docs/architecture.md#the-star-maps-stats).

## What Is There Today

[![Atlas on a laptop: Missions for four invented clients, with an open story beside the list showing its place in the work breakdown, its acceptance criteria with a test each, and three pull requests, merged, open with checks passing, and draft](docs/images/console-missions.png)](https://lekman.github.io/atlas/?path=/story/pages-console-with-a-story--open-story)

The screenshot uses invented clients. It opens its live story in
[the Storybook](https://lekman.github.io/atlas/).

## How the Harness Works

You talk to one coordinating agent. It plans, briefs the other agents and
answers what it may. The Atlas harness carries the questions, status, tasks,
rules and handoffs between them, and the agents build on several machines.
Solid boxes work today; dashed boxes are planned in the
[roadmap](.github/wbs/shape.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/atlas-harness-dark.svg">
  <img src="docs/images/atlas-harness-light.svg" width="420" alt="You talk to one coordinating agent, which plans, briefs and answers what it may. Below it, the Atlas harness carries questions to the coordinating agent, status, messages and tasks, rules, and handoffs to a session; a handoff ledger, a scheduler, budgets and an emergency stop are planned. Agents on three machines receive briefs and send results and evidence back.">
</picture>

Atlas is personal. Shared work stays in Jira, GitHub or Monday. Atlas keeps a
pointer to each shared item together with your own grade, effort and notes. It
runs on a computer you own and is reachable only inside your own private
network.

## What You Can Do

The menu holds five sections, in this order:

| Section  | What it holds                                                                                                                 |
| -------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Map      | Every client, its work and its agents as a star map, with your level and streak                                               |
| Missions | Tasks, Meetings, Tickets and Finance; under Tasks, the day's progress, the stand-up and the work for today, tomorrow or later |
| Agents   | Every agent by client: what it is doing, a live view of its work, and its messages to you                                     |
| Shields  | Host health, the link to your server, and each integration                                                                    |
| Log      | Finished work and its points, by day or by week                                                                               |

In Missions you can:

- see the day's scope, which is the number of tasks, their effort by size,
  meeting time and the blocked tasks left out (Atlas sets no limit, because
  what fits a day is your call);
- narrow the list to one client with the scope button;
- open a task, change its status, value and effort in place, mark it done, or
  move it to today, tomorrow or the backlog;
- press **Triage** to have your coordinating agent suggest a value and an
  effort for every task that has none. When its suggestions arrive, the
  Triage pane opens; change any, then save.

In Agents, an agent's page shows its live view, the tasks it works on, and
its done, error and waiting messages, five to a page.

Anthropic's article
[Building always-on agents](https://claude.com/resources/articles/building-always-on-agents)
names five parts around an agent that sleeps and wakes. They are an event
inbox, timers, memory, permissions and an outbox. Atlas is the outbox, because
it is where questions and status reach you. Each question an agent asks
with `ask_question` reaches your coordinating agent as a message, with its
choices (`ATLAS_QUESTIONS_TO`, `commander` by default). The answer it gives
with `answer_question` goes back to the agent as a message in its event
inbox. A prompt that holds a Herdr terminal, such as `AskUserQuestion` or a
permission prompt, is not relayed: it waits in that terminal, and you answer
it there, in the agent's chat or on the map.
This needs two settings on
the Atlas server: `ATLAS_TASKS_API_URL`, the tasks server's HTTP address, and
`ATLAS_TASKS_API_TOKEN_COMMAND`, a command that prints its token. Without
them Atlas keeps your answers and does not send them. See
[Agents' Questions](docs/architecture.md#agents-questions). The ai-toolkit page
[Always-On Agents](https://github.com/lekman/ai-toolkit/blob/main/practices/always-on/README.md)
checks a whole setup against the article.

On a phone away from your server, moves are queued and applied when the
server is back. The top bar always says which state you are in: Live, Stored
copy, or Queued with a count.

[![Atlas on a laptop: the Missions list on the left and the selected task with its pull requests on the right](docs/images/console-laptop-task.png)](https://lekman.github.io/atlas/?path=/story/pages-console--task-detail-on-a-laptop)

## Where It Runs

Atlas lays itself out from the space it is given, so one page serves:

| Where                              | Layout                                          |
| ---------------------------------- | ----------------------------------------------- |
| A sidebar beside a Claude artifact | One pane, the list or the task with a back link |
| A folding phone, closed            | One pane                                        |
| A folding phone, open              | The list and the task meet at the fold          |
| A laptop browser                   | The list at reading width, the task beside it   |

<a href="https://lekman.github.io/atlas/?path=/story/pages-console--in-the-sidebar"><img src="docs/images/console-sidebar.png" width="420" alt="Atlas at sidebar width: one pane with the Missions list and the menu along the bottom"></a>

The menu sits along the bottom of the screen. In a narrow sidebar it shows
icons only. **Settings → Menu position** moves it to the left or right edge
instead, and Atlas remembers your choice on that device.

## Install

### What You Need

- A computer that stays on, to run the Atlas server. Atlas is used on macOS.
- [Tailscale](https://tailscale.com) on that computer and on every device you
  open Atlas from. Atlas is never exposed to the internet.
- [Bun](https://bun.sh) 1.3 and Git.
- The local dashboard server from the
  [live dashboard](https://github.com/lekman/ai-toolkit/tree/main/practices/live-dashboard)
  practice in lekman/ai-toolkit. Atlas reads your worklist through it.

### Steps

1. Get Atlas.

   ```sh
   git clone https://github.com/lekman/atlas.git
   cd atlas
   bun install
   ```

2. Describe your clients. Copy the example configuration and replace the
   invented clients with your own. Keep the file outside the repository.

   ```sh
   cp apps/sidebar/sidebar.config.example.json ~/atlas.config.json
   ```

3. Build the page with your configuration.

   ```sh
   (cd apps/sidebar && SIDEBAR_CONFIG=~/atlas.config.json bun run build:console)
   ```

4. Start the server. Point it at the page and at the command that starts the
   dashboard server.

   ```sh
   ATLAS_CONSOLE_FILE="$PWD/apps/sidebar/dist-console/console.html" \
   ATLAS_DASHBOARD_MCP_COMMAND="bun $PWD/apps/dashboard-host/src/main.ts" \
   bun run --cwd apps/server start
   ```

   The server listens on `127.0.0.1:7400`. Set `ATLAS_PORT` to use another
   port.

5. Share it on your tailnet.

   ```sh
   tailscale serve --bg 7400
   ```

6. Open `https://<computer>.<tailnet>.ts.net/console` on your phone or laptop.
   On a phone, add it to the home screen.

To keep Atlas running after a restart, start the command in step 4 from a
launchd agent on macOS or a systemd service on Linux.

### Configuration

The configuration file from step 2 is read when the page is built, so a
change needs step 3 again. Besides clients and trackers it takes these
optional settings at its top level:

| Setting         | What it does                                                                                                                                                                                                   |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `planets`       | Fixed Star Map planet designs, by an agent's name or a planet's title, one of `desert`, `dust`, `jungle`, `settled`, `ice`, `ocean`, `gas-giant`, `ring-habitat` and `belt-station`: `{ "Ops Desk": "ocean" }` |
| `carrierAgents` | Agent ids the Star Map draws as the carrier, such as Commander's: `["commander"]`                                                                                                                              |
| `shortcuts`     | The Shortcuts panel on an agent's page, as `[{ "label": "Commit", "command": "/git:commit" }]`. A button puts its command in the send box and sends nothing. An empty list hides the panel                     |

Without `shortcuts`, the panel offers Commit (`/git:commit`), Next task
(`/planner:next`), Today (`/planner:today`), Share page (`/share:page`), Tone
check (`/tone:write`), Wrap session (`/wrap:session`), Handover
(`/wrap:handover`) and Restart sessions (`/commander:restart`). A label is at
most 40 characters and a command starts with `/`. A list that breaks these
rules is ignored, with a warning in the browser console, and the default
list shows. A shortcut whose command the agent's Claude Code session does
not have shows dimmed, with the reason.

### In the Claude Desktop App

The built page is a single HTML file. You can publish
`apps/sidebar/dist-console/console.html` as a Claude artifact and keep it open
in the sidebar beside your chat. In the desktop app the page reads your
worklist through the same local dashboard server. Declare it as
`host:dashboard`, with the tools the page calls. The list is
`dashboardTools` in `apps/server/src/dashboard-host.ts`.

### In VS Code

The Atlas extension in lekman/ai-toolkit (`packages/vscode-planner`) shows the
same page in a VS Code sidebar, and **Atlas: Open in Editor** opens it at full
width in an editor tab. It reads the page from your Obsidian vault. Copy the
build there with:

```sh
(cd apps/sidebar && ATLAS_VAULT_SYNC="/path/to/vault/_Dashboard Sync" bun run publish:vault)
```

## Inspirations

Atlas borrows ideas from the films, series, games and other work below, and
in one case code. Where Atlas adapts code, [NOTICE](NOTICE) carries the original licence, and each adapted
module names what it adapts. Where Atlas borrows only a look, it draws its own
version and copies no names, logos or artwork.

| Source                                                                                                                                  | What Atlas takes from it                                                                                                                                                                         | How                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Dune, Battlestar Galactica and EVE Online                                                                                               | The setting of the Star Map: how its space, its worlds and its ships feel                                                                                                                        | Mood only                                                                       |
| The battlestar of the 2004 television series Battlestar Galactica                                                                       | The shape of the commander's carrier: a long armoured hull with ribbed sides, a raised spine and a flight pod on each side                                                                       | Shape only. The geometry is Atlas's own, with no names, emblems or red markings |
| Vangelis's score for Blade Runner (1982)                                                                                                | The background music in the settings: three slow, dark ambiences named Android Rain, Nexus Tower and Outer Worlds, made for relaxing while you work                                              | Mood only. Atlas makes the music in the browser and plays no recording          |
| [Starfall](https://github.com/e01-ai/starfall) by e01.ai                                                                                | The Star Map's deep-space sky, the hull material, the corvette and frigate hulls, and drawing ships at three levels of detail                                                                    | Code adapted under the MIT licence                                              |
| [Oblivion GFX](https://gmunk.com/Oblivion-GFX), the interface graphics GMUNK (Bradley G. Munkowitz) and his team made for the 2013 film | The style of the Star Map's panels, which is being added: thin lines, corner brackets, rings with tick marks, spaced capitals for short labels, and few elements on a dark ground                | Style only                                                                      |
| [Building always-on agents](https://claude.com/resources/articles/building-always-on-agents) by Anthropic                               | The five parts around an agent that sleeps and wakes, and Atlas's place among them as the outbox                                                                                                 | Ideas                                                                           |
| Printed maps and drawings                                                                                                               | The look of the other worlds: an engraved sea chart for Mariner, an ink-wash scroll for Samurai, a hospital wayfinding map for Doctor, a planting plan for Gardener and a trail map for Woodsman | A new drawing in each tradition. See [Worlds](docs/worlds.md)                   |

A borrowed look never overrides Atlas's own rules. Status colours, text
contrast, plain words on buttons and the real term one step away hold in
every world. See [Rules Every World Keeps](.claude/rules/worlds.md).

## Privacy

Your tasks, clients and notes stay on your own computer and travel only
inside your tailnet. The repository holds no client content. Every example
uses an invented consultancy and four invented clients.

## Building or Changing Atlas

See [Maintainers](MAINTAINERS.md).

## Licence

[MIT](LICENSE)

The picture at the top was made with AI (Higgsfield) for this repository. Its words are drawn from [the banner page](docs/banner/banner.html); run `bun docs/banner/render.ts` after a change.
