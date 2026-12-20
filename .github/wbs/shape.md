# Shape: Atlas harness and interfaces

Tree version 1. Generated from `tree.yaml`; do not edit by hand.

| Epic | Title                                                                       | Features | Leaves | Sizes     | Passed     |
| ---- | --------------------------------------------------------------------------- | -------- | ------ | --------- | ---------- |
| E-1  | Harness: sessions are known, supervised and stoppable                       | 4        | 10     | 6S 4M 0L  | not graded |
| E-2  | Harness: usage is measured and work continues across accounts               | 3        | 10     | 5S 5M 0L  | not graded |
| E-3  | Harness: handoffs, questions and routines run through Atlas                 | 6        | 20     | 15S 5M 0L | not graded |
| E-4  | Harness: goals, the roadmap, the catalog and factory state are in one place | 6        | 18     | 9S 9M 0L  | not graded |
| E-5  | Harness: Atlas is safe to depend on                                         | 3        | 8      | 6S 2M 0L  | not graded |
| E-6  | Web UI: the console shows what the harness holds                            | 4        | 10     | 5S 5M 0L  | not graded |
| E-7  | VS Code extension: the console in the editor                                | 2        | 5      | 2S 3M 0L  | not graded |
| E-8  | Claude artifact console: the console beside a chat                          | 2        | 4      | 2S 2M 0L  | not graded |

## E-1 Harness: sessions are known, supervised and stoppable

The owner sees every agent session in one registry and can restart, pause or stop any of them from Atlas.

- **F-1** Session registry (feature)
  - **S-1** List every session with its client, account, machine, address and state (story, M)
  - **S-2** Record who each session reports to (story, S)
  - **T-1** Report the start and the end of a session from the plugin hooks (task, S)
- **F-2** Restart with handover (feature)
  - **S-3** Restart a session with its handover note (story, M)
  - **S-4** Start a session under a chosen account profile (story, S)
- **F-3** Emergency stop and watchdogs (feature)
  - **S-5** Pause every session on every machine with one action (story, M)
  - **S-6** Resume the paused sessions (story, S)
  - **S-7** Flag a task that is claimed but idle (story, S)
- **F-19** Work starts from an approved leaf (feature)
  - **S-43** Refuse a task session whose work names no approved leaf (story, M)
  - **S-44** Start an exploration or an incident session with a recorded exception (story, S)

## E-2 Harness: usage is measured and work continues across accounts

The owner knows what each account, session and client uses, and work goes on when one account nears its limit.

- **F-4** Usage records (feature)
  - **T-2** Find which usage figure Claude Code gives to a script (task, exploration, S)
  - **S-8** Record usage for each account and session (story, M)
  - **S-9** Attribute usage to a client (story, S)
- **F-5** Account switching (feature)
  - **S-10** Start a new session on the account with more room (story, S)
  - **S-11** Restart idle sessions on the other account past a threshold (story, M)
  - **S-12** Report when work can resume if every account is spent (story, S)
- **F-6** Budgets and run brake (feature)
  - **S-13** Set a budget for a client and for an agent (story, M)
  - **S-14** Warn when a budget reaches a set share (story, S)
  - **S-15** Start no subagent once a budget is spent (story, M)
  - **S-16** Stop a session that loops (story, M)

## E-3 Harness: handoffs, questions and routines run through Atlas

A handoff, a question or a routine runs through Atlas code, and Commander only plans, briefs, chooses and reports.

- **F-7** Questions fully in Atlas (feature)
  - **S-17** Keep every question a session asks as an Atlas record (story, S)
  - **S-18** Wake the asking session with the answer and its question id (story, S)
- **F-8** Handoff ledger (feature)
  - **S-19** Record each handoff with its id and state (story, M)
  - **S-20** Read the open handoffs for the roll-call from Atlas (story, S)
  - **S-21** Write the ledger file on every change (story, S)
  - **T-3** Find whether the database or the files are the source of the ledger (task, exploration, S)
- **F-9** Dispatch (feature)
  - **S-22** Queue a brief until its session is idle, then deliver it (story, M)
  - **S-23** Close a handoff from its reply (story, S)
  - **S-24** Pass a dashboard request to Commander without the bridge (story, S)
- **F-10** Scheduler (feature)
  - **S-25** Run a routine on a schedule (story, M)
  - **S-26** State what happens to an overlapping or a missed run (story, S)
  - **S-27** Nudge an idle session that has open work (story, S)
- **F-11** Tasks in the Atlas database (feature)
  - **T-4** Find how the tasks and their history move into the Atlas database (task, exploration, S)
  - **S-28** Serve the task tools from Atlas (story, M)
  - **S-29** Move the tasks and their history into the Atlas database (story, M)
- **F-12** Retire the old pieces (feature)
  - **T-5** Retire the separate task server (task, S)
  - **T-6** Retire the dashboard bridge (task, S)
  - **T-7** Retire the session restore job and the restart script (task, S)
  - **T-8** Retire the brief jobs and the briefs folder (task, S)
  - **T-9** Retire the roster file kept by hand (task, S)

## E-4 Harness: goals, the roadmap, the catalog and factory state are in one place

The owner finds a goal, a roadmap item, its factory stage and a system of the platform through Atlas and through search.

- **F-13** Feature work from the work breakdown (feature)
  - **T-10** Create the issues from the approved tree and record the baseline (task, M)
  - **T-11** Turn the work breakdown gate from report to block (task, S)
- **F-14** Search over the work breakdown and the issues (feature)
  - **T-12** Find how the search index takes repository files and issues (task, exploration, S)
  - **S-30** Find a work breakdown node by search after a push (story, M)
  - **S-31** Find an issue by search after it changes (story, M)
- **F-15** System catalog (feature)
  - **S-32** Serve the catalog's entities from the Atlas API (story, M)
  - **T-13** Check the catalog's references in CI (task, S)
  - **S-33** Find a catalog entry by search (story, S)
- **F-16** Factory read model (feature)
  - **S-34** Hold the stage and the risk class of each item (story, M)
  - **S-35** Hold the evidence card of each item (story, M)
  - **S-36** Hold the baseline size of each repository (story, S)
  - **S-37** Hold whether the requirements of each item are ready (story, S)
- **F-17** Goals above tasks (feature)
  - **S-38** Link a task to a goal (story, S)
  - **S-68** Give each goal a test that says when it has passed (story, S)
  - **S-39** Report progress against each goal in the brief and the wrap (story, M)
- **F-18** Learning loop (feature)
  - **S-40** Collect the day's corrections at the wrap (story, M)
  - **S-41** Apply a proposed memory note and list it in the wrap (story, S)
  - **S-42** Open one pull request with the proposed skill patches (story, M)

## E-5 Harness: Atlas is safe to depend on

The owner deploys the harness in one local step, and dispatch goes on while Atlas is down.

- **F-20** Deploy from a local release branch (feature)
  - **S-45** Deploy the local release branch with one command (story, S)
  - **S-46** Refuse a release branch that does not contain main (story, S)
  - **S-47** Show the deployed commit and whether main holds it (story, S)
- **F-21** Work goes on while Atlas is down (feature)
  - **S-48** Save a handoff or a question as a vault note while Atlas is down (story, M)
  - **S-49** Reconcile the vault notes into the database when Atlas returns (story, M)
  - **S-50** Alert the owner's phone when Atlas stops answering (story, S)
- **F-22** Harness apart from the interfaces (feature)
  - **T-14** Refuse an interface import of harness code in the architecture check (task, S)
  - **T-15** Show the harness and each interface as containers in the architecture document (task, S)

## E-6 Web UI: the console shows what the harness holds

The owner reads usage, the roadmap, factory state and the roster in a browser on a phone or a laptop.

- **F-23** Usage and budgets view (feature)
  - **S-51** Show usage for each account, session and client (story, M)
  - **S-52** Show each budget and how much of it is used (story, S)
- **F-24** Roadmap view (feature)
  - **S-53** Show the tree with the state of each node's issue (story, M)
  - **S-54** Open a leaf's issue from the roadmap (story, S)
- **F-25** Factory view (feature)
  - **S-55** Show the stage, risk class and evidence of each item (story, M)
  - **S-56** Show the baseline size of each repository (story, S)
  - **S-57** List first the items whose requirements are weak (story, S)
- **F-26** Roster, brief and wrap views (feature)
  - **S-58** Show the roster from the session registry (story, S)
  - **S-59** Show the morning brief as a view (story, M)
  - **S-60** Show the wrap as a view (story, M)

## E-7 VS Code extension: the console in the editor

The owner reads the same console views in a VS Code view and opens what an item points to in the editor.

- **F-27** Console views in VS Code (feature)
  - **S-61** Show the new views under the content policy of VS Code (story, M)
  - **S-62** Open a roadmap leaf's issue or tree file in the editor (story, S)
- **F-28** Extension package (feature)
  - **T-16** Move the code of the extension into this repository (task, M)
  - **S-63** Build the extension file from an Atlas release (story, M)
  - **S-64** Tell the owner when the installed extension is behind the server (story, S)

## E-8 Claude artifact console: the console beside a chat

The owner reads the same console views as a Claude artifact, and each deploy brings the artifact up to date.

- **F-29** Artifact build (feature)
  - **S-65** Build the artifact console from the views of the web UI (story, M)
  - **T-17** Declare the capabilities the artifact needs in the repository (task, S)
- **F-30** Publish on deploy (feature)
  - **S-66** Publish the artifact as a step of the deploy (story, M)
  - **S-67** Show in Shields whether the artifact matches the server (story, S)

## Open Disagreements

None.

## Failed Groups

None.
