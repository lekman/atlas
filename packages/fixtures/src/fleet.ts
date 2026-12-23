/**
 * The sample dataset with a fifth client and a fleet of twenty agents, as
 * an operator's own map grows: Fenwick Gardens joins with a workstream, two
 * tasks and two agents, and three more agents join the clients already
 * there. Stories use it to prove the names on the Star Map stay apart when
 * many bodies share the screen.
 *
 * Every name is invented. See .claude/rules/client-content.md.
 */
import { type Agent, Dataset } from "@atlas/core";

import { sampleDataset } from "./dataset";

/** The client that joins. */
export const fleetClientId = "fenwick";

const confidential = {
  classification: "client-confidential",
  boundary: "home-server",
} as const;

/** One more agent, in a group, working on the given tasks. */
const agent = (
  id: string,
  name: string,
  groupId: string,
  status: Agent["status"],
  workingOn: string[],
): Agent => ({
  id,
  ...confidential,
  groupId,
  name,
  accountId: "claude-work",
  host: "Mac mini",
  reach: "remote-control",
  status,
  workingOn,
  note: `${name} at work`,
});

/** The sample dataset with five clients and twenty agents. */
export const fleetDataset: Dataset = Dataset.parse({
  ...sampleDataset,
  clients: [
    ...sampleDataset.clients,
    { id: fleetClientId, ...confidential, name: "Fenwick Gardens" },
  ],
  groups: [
    ...sampleDataset.groups,
    {
      id: "spring-launch",
      ...confidential,
      clientId: fleetClientId,
      name: "Spring launch",
    },
  ],
  workstreams: [
    ...sampleDataset.workstreams,
    {
      id: "fenwick-shop",
      ...confidential,
      clientId: fleetClientId,
      title: "Online shop",
      order: 1,
    },
  ],
  items: [
    ...sampleDataset.items,
    ...[
      ["fenwick-catalogue", "Load the seed catalogue", "doing"],
      ["fenwick-checkout", "Test the checkout", "todo"],
    ].map(([id, title, state]) => ({
      id,
      ...confidential,
      clientId: fleetClientId,
      workstreamId: "fenwick-shop",
      title,
      state,
      priority: "normal",
    })),
  ],
  agents: [
    ...sampleDataset.agents,
    agent("catalogue", "Catalogue", "spring-launch", "running", [
      "fenwick-catalogue",
    ]),
    agent("checkout", "Checkout", "spring-launch", "waiting", [
      "fenwick-checkout",
    ]),
    agent("load-test", "Load test", "partner-api", "running", []),
    agent("copy-editor", "Copy editor", "demo", "watching", []),
    agent("migration", "Migration", "go-live", "blocked", []),
  ],
});
