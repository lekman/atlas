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
| `sources.yaml` | The 24 numbered statements the roadmap must satisfy, with origins   |
| `tree.yaml`    | The tree: 8 epics, 31 features, 66 stories and 13 tasks (118 nodes) |
| `shape.md`     | The tree as a page to read. A script writes it, so do not edit it   |

## How the Tree Is Cut

The harness and the interfaces are separate branches, because they are
separate parts of Atlas. The harness is the code that keeps sessions,
handoffs, usage and state. It has no screen of its own. An interface shows
what the harness holds and has no mechanics of its own.

| Epic | Branch                  | What it delivers                                              |
| ---- | ----------------------- | ------------------------------------------------------------- |
| E-1  | Harness                 | Session registry, restart, emergency stop, the leaf gate      |
| E-2  | Harness                 | Usage records, account switching, budgets and the run brake   |
| E-3  | Harness                 | Questions, the handoff ledger, dispatch, the scheduler        |
| E-4  | Harness                 | Jira tickets, search, the catalog, factory state, goals       |
| E-5  | Harness                 | Deploys from a local branch, and work while Atlas is down     |
| E-6  | Web UI                  | The Usage, Roadmap and Factory views, the roster, a Jira list |
| E-7  | VS Code extension       | The same views in a VS Code view, and the extension package   |
| E-8  | Claude artifact console | The artifact built here and published on each deploy          |

The [system catalog](../../catalog/README.md) lists the same parts as
entities, with the planned harness components marked as planned.

## Where the Tree Stands

The tree is a draft at stage 5 of the practice. The owner has not approved
its shape.

- **Scripted checks pass.** `wbs-gate check` reports no failure on the 118
  nodes and 24 source items.
- **No grader has scored it.** The practice asks three graders to score each
  of the 39 parent groups. That has not been run, so `shape.md` shows every
  epic as not graded.
- **One writer wrote every branch.** The practice asks for one writer per
  epic.
- **It has no baseline and no issues.** The practice creates the issues only
  after the owner approves the shape, because detail written on a wrong
  structure is wasted. Task T-7 creates them.
- **The gate reports and does not block.** `.github/workflows/wbs.yml` runs
  in report mode. Task T-8 turns it to block.

## Choices Made in the Tree

- **The Atlas services deploy from a local branch named `release`.** The
  deploy moves `release` to a chosen commit and restarts the services on it,
  so a deploy does not wait for a merged pull request. The deploy refuses a
  `release` that lacks a commit of `main`. Today the deploy script still
  checks out `origin/main`, and feature F-20 changes that. Merging a pull
  request keeps the repository's rules.
- **The search index reads this folder and the issues directly.** GitHub
  events feed it, through the same intake that moves tasks today. Nothing is
  copied into a notes vault (F-14).
- **Work already done is not in the tree.** Moving the sessions to the
  Mac mini and adopting the whole Biome preset are roadmap items that are
  finished or under way outside this repository's feature work.
- **No client is named.** The roadmap says "a client's Jira" where the
  source names the client, because this repository is public.

## Open Questions

Each question blocks the leaf or feature it names from being ready. The
owner decides every one unless the line says otherwise.

| About    | Question                                                                                        |
| -------- | ----------------------------------------------------------------------------------------------- |
| The tree | Is the shape approved, and should the graders score it first?                                   |
| E-7      | The extension's code is in ai-toolkit. Does it move to this repository, or do issues go there?  |
| E-7, E-8 | Do these branches hold anything beyond the same views and their packaging?                      |
| F-4      | Does Claude Code give a script a usage figure, and how often should it be read? (T-2 finds out) |
| F-5      | What threshold triggers a switch, and which clients may never change account?                   |
| F-5      | Do the provider's terms allow one person to rotate two subscriptions?                           |
| F-6      | Is a budget a share of usage or an amount of money, and what happens at the limit?              |
| F-8      | Is the Atlas database the source with file exports, or are the files the source?                |
| E-3      | Does the task database merge into Atlas or stay separate? The tree assumes separate             |
| F-13     | What does the server lack for Jira today? The sidebar reads Jira through the dashboard host     |
| F-14     | How does the search index take a repository file and an issue? (T-9 finds out)                  |
| F-15     | Are the owners in the catalog right? They follow each session's stated role                     |
| F-16     | Which factory stages does Atlas show first?                                                     |
| F-17     | How do goals overlap with GitHub epics and project boards?                                      |
| F-18     | May a memory note be applied without approval, and how is client material kept out?             |
| F-20     | Is `release` the branch to deploy from?                                                         |
| E-5      | What must still work when Atlas is down, beyond handoffs through Herdr?                         |

## Working With the Tree

Run the commands from a checkout of lekman/ai-toolkit, with this folder as
the argument.

```sh
WBS="bun packages/wbs-gate/src/cli.ts"
$WBS check ../atlas/.github/wbs   # the scripted shape rules
$WBS view ../atlas/.github/wbs    # writes shape.md
```

A node id such as S-12 is stable and never changes when the node moves. Once
the issues exist, tests, commits and pull requests use the issue number and
not the node id.
