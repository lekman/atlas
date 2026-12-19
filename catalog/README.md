# System Catalog

The catalog lists every system, machine, session and service of the agent
platform that Atlas is the console for. It is for a person or an agent who
needs to know what exists, who answers for it and where it runs.

## Format

The entries are [Backstage](https://backstage.io/docs/features/software-catalog/descriptor-format/)
entity files, in YAML. Backstage is an open source developer portal, and its
entity format is a common way to describe systems in plain files. No
Backstage installation is needed. A search index or Atlas can read the files
as they are, and a Backstage installation can load them from
`catalog-info.yaml` at the root of the repository.

## The Files

| File                    | Holds                                                           |
| ----------------------- | --------------------------------------------------------------- |
| `owners.yaml`           | The owner, and one group for each session that looks after part |
| `platform.yaml`         | The platform as one system, and its two databases               |
| `machines.yaml`         | The four machines                                               |
| `sessions.yaml`         | The Claude Code sessions                                        |
| `atlas-harness.yaml`    | Atlas, and the harness inside it, with its planned components   |
| `atlas-interfaces.yaml` | The web UI, the VS Code extension and the Claude artifact       |
| `services.yaml`         | The services outside Atlas                                      |
| `external-systems.yaml` | The outside systems the platform talks to                       |

## How to Read an Entry

| To find             | Read                                                        |
| ------------------- | ----------------------------------------------------------- |
| What it is          | `metadata.description`                                      |
| Who answers for it  | `spec.owner`, a user or a group from `owners.yaml`          |
| Where it runs       | The `resource:` entry of type `machine` in `spec.dependsOn` |
| What it talks to    | The other entries in `spec.dependsOn`                       |
| Where its source is | `metadata.links`                                            |
| Whether it exists   | `spec.lifecycle`, which is `production` or `planned`        |
| Which part of Atlas | The tag `harness` or `interface`                            |

Backstage itself uses the lifecycle values `experimental`, `production` and
`deprecated`. This catalog adds `planned` for a component that is on the
[roadmap](../.github/wbs/README.md) and does not exist yet.

## Rules for the Catalog

- **No client is named.** This repository is public. An entry says "a
  client's tickets" and names the vendor, such as Jira or monday.com.
- **No address, account name or secret.** An entry names a machine by its
  role and never by its host name.
- **Names are written out in full,** except a name that is the real name of
  the thing, such as `tasks-mcp`.

## What Is Not Checked Yet

- The sessions and their machines follow a diagram of the platform dated
  19 December 2026. Sessions were moving from the MacBook to the Mac mini
  on that day.
- The owners follow each session's stated role. The person who owns the
  platform has not confirmed them entry by entry.
- A service whose source is not in a public repository has no link.
- No check in CI reads the catalog. A script checked by hand that every
  reference names an entry that exists, and task T-10 of the roadmap makes
  that a check in CI.
