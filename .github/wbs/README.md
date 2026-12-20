# Atlas Roadmap as a Work Breakdown

This folder holds the roadmap for Atlas as a tree of epics, features, stories
and tasks. It is for anyone who plans or builds Atlas, and it needs no
knowledge of the conversations that led to it.

The tree follows the
[Work Breakdown Shape Gate](https://github.com/lekman/ai-toolkit/blob/main/practices/factory/wbs/README.md)
of ai-toolkit. That practice calls the tree a WBS, a work breakdown
structure.

## Where Each Kind of Work Is Planned

| Work                                         | Planned in                                  |
| -------------------------------------------- | ------------------------------------------- |
| A feature, a fix or a task for this codebase | This tree, and the GitHub issue of its leaf |
| A question to the owner, and its answer      | Atlas, in Beam                              |
| A personal task, or a task for a client      | Atlas, in Missions                          |

Feature work for this repository is no longer kept as Atlas tasks or as
notes in a vault. Atlas still shows it, because the roadmap is to become a
view in the console (F-24).

## The Files

| File           | Holds                                                               |
| -------------- | ------------------------------------------------------------------- |
| `sources.yaml` | The 26 numbered statements the roadmap must satisfy, with origins   |
| `tree.yaml`    | The tree: 8 epics, 30 features, 68 stories and 17 tasks (123 nodes) |
| `shape.md`     | The tree as a page to read. A script writes it, so do not edit it   |

## How the Tree Is Cut

The harness and the interfaces are separate branches, because they are
separate parts of Atlas. The harness is the code that keeps sessions,
handoffs, usage and state. It has no screen of its own. An interface shows
what the harness holds and has no mechanics of its own.

| Epic | Branch                  | What it delivers                                             |
| ---- | ----------------------- | ------------------------------------------------------------ |
| E-1  | Harness                 | Session registry, restart, emergency stop, the leaf gate     |
| E-2  | Harness                 | Usage records, account switching, budgets and the run brake  |
| E-3  | Harness                 | Questions, the ledger, dispatch, the scheduler, the tasks    |
| E-4  | Harness                 | Search, the catalog, factory state, goals, the learning loop |
| E-5  | Harness                 | Deploys from a local branch, and work while Atlas is down    |
| E-6  | Web UI                  | The Usage, Roadmap and Factory views, and the roster         |
| E-7  | VS Code extension       | The same views in a VS Code view, and the extension package  |
| E-8  | Claude artifact console | The artifact built here and published on each deploy         |

The [system catalog](../../catalog/README.md) lists the same parts as
entities, with the planned harness components marked as planned.

## Where the Tree Stands

The owner approved the shape on 19 December 2026, and `tree.yaml` records
that as its baseline. From then on the issues are the source of truth.

- **Every node has a GitHub issue.** An epic holds its features as
  sub-issues, and a feature holds its stories and tasks. `tree.yaml` records
  each issue number.
- **The issues hold no build detail yet.** Acceptance criteria, done-when
  lines, test plans and risk classes say "Not written yet", and every issue
  keeps the `needs-ready-check` label. The builder writes the detail before
  work starts on an item, and the owner approves it.
- **No grader scored the tree.** The owner chose to approve it without the
  grading pass of the practice. One writer wrote every branch. The scripted
  checks pass on the 123 nodes and 26 source items.
- **No issue has a milestone,** because the order of the roadmap is not
  decided.
- **The gate reports and does not block.** `.github/workflows/wbs.yml` runs
  in report mode. Task T-11 turns it to block.
- **The repository has no issue forms and no issue types.** The issues were
  written in the shape of the ai-toolkit forms. A personal account has no
  issue types, so the labels carry the type.

## Decisions of 19 December 2026

The owner decided these when he approved the shape.

| About      | Decision                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------- |
| The tree   | The shape is approved with no grading pass                                                        |
| E-7        | The code of the VS Code extension moves into this repository (T-16)                               |
| E-7, E-8   | These branches hold the same views and their packaging, and nothing more                          |
| F-5        | A switch starts at 80 percent of the limit on the first account and at 90 percent on the second   |
| F-5        | No client is held to one account, and the owner confirms that the provider's terms allow a switch |
| F-6        | At the limit of a budget, Atlas starts no more subagents and the owner steps in                   |
| E-3        | The task database merges into Atlas (F-11)                                                        |
| F-15       | Jira needs no new work in the server. It was missing from the catalog, which now lists it         |
| F-15       | The owners in the catalog stand for now                                                           |
| F-16, F-25 | Factory state shows first the items that need attention, which are mostly weak requirements       |
| F-18       | A memory note may be applied without approval. A skill patch still needs a pull request           |
| F-20       | The Atlas services deploy from a local branch named `release`                                     |
| F-21       | While Atlas is down, agents save data as notes in the vault, and the server reconciles them later |

On 20 December 2026 the owner settled what a goal is (F-17). A goal is an
outcome that the owner or a client wants by a date, and that no single task
delivers. Each goal states a test that says when it has passed (S-68). The
feature work of this repository needs no goals, because the outcome of an
epic plays that part.

Three more choices follow from the owner's words on 19 December.

- **A deploy does not wait for a merged pull request.** The deploy moves
  `release` to a chosen commit and restarts the services on it. It refuses a
  `release` that lacks a commit of `main`. Today the deploy script still
  checks out `origin/main`, and feature F-20 changes that. Merging a pull
  request keeps the repository's rules.
- **The search index reads this folder and the issues directly.** GitHub
  events feed it, through the same intake that moves tasks today. Nothing is
  copied into a notes vault (F-14).
- **No client is named.** The roadmap says "a client" where the source names
  one, because this repository is public.

Work already done is not in the tree. Moving the sessions to the Mac mini
and adopting the whole Biome preset were finished or under way before the
tree was written.

## Open Questions

None of these blocks the tree. Each has a research task, or waits for a
measurement. The owner decides every one.

| About | Question                                                                     | Found out by  |
| ----- | ---------------------------------------------------------------------------- | ------------- |
| F-4   | Which usage figure can a script read from Claude Code, and how often?        | T-2           |
| F-6   | Is a budget a share of usage or an amount of money?                          | T-2, then F-4 |
| F-8   | Is the Atlas database the source with file exports, or are the files?        | T-3           |
| F-11  | How do the tasks and their history move into the Atlas database?             | T-4           |
| F-14  | How does the search index take a repository file and an issue?               | T-12          |
| F-18  | How is client material kept out of a public repository in the learning loop? | The owner     |

## Working With the Tree

Run the commands from a checkout of lekman/ai-toolkit, with this folder as
the argument.

```sh
WBS="bun packages/wbs-gate/src/cli.ts"
$WBS check ../atlas/.github/wbs   # the scripted shape rules
$WBS view ../atlas/.github/wbs    # writes shape.md
```

A node id such as S-12 is stable and never changes when the node moves.
Tests, commits and pull requests use the issue number and not the node id.
