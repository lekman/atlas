// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
/**
 * Invented agents and Herdr terminals for the console's component stories,
 * in the fixtures' world: Kestrel Freight's depot work. Nothing here is
 * real; see .claude/rules/client-content.md.
 */
import { sampleTerminalAddress } from "@atlas/fixtures";

import type { AgentRecord } from "../agent-state";
import type { HerdrTerminal } from "../herdr";

/** The stories' time: Monday 19 October 2026, half past nine. */
export const STORY_NOW = new Date(2026, 9, 19, 9, 30);

/** A time `minutes` before the stories' time, ISO 8601. */
export const ago = (minutes: number) =>
  new Date(STORY_NOW.getTime() - minutes * 60000).toISOString();

/** A terminal on the server, its turn over and its last message handing the reader two things. */
export const holdingTerminal: HerdrTerminal = {
  address: sampleTerminalAddress,
  machine: "server",
  terminal: "t8",
  agent: "claude-code",
  folder: "depot",
  cwd: "/work/depot",
  state: "live",
  status: "done",
  where: "Field Laptop / 1",
  space: "Field Laptop",
  tab: "1",
  turn: 12,
  lastSaid: {
    at: ago(3),
    text: "The yard alerts are moved.\n\n**Do**\n1. Check the yard dashboard.\n2. Say whether the depot alerts go next.",
  },
};

/** A terminal on the laptop that waits on a question mid-turn. */
export const questionTerminal: HerdrTerminal = {
  address: "laptop/t2",
  machine: "laptop",
  terminal: "t2",
  agent: "claude-code",
  folder: "scratch",
  cwd: "/work/scratch",
  state: "live",
  status: "blocked",
  where: "Scratch / 1",
  space: "Scratch",
  tab: "1",
  turn: 3,
  blocked: {
    kind: "question",
    message: "answer: Which queue first? (Depot · Yard)",
    question: "Which queue first?",
    options: ["Depot", "Yard"],
  },
};

/** Kestrel Freight's field agent, in a Herdr terminal, with a task and live readings. */
export const fieldAgent: AgentRecord = {
  id: "field",
  name: "Field Laptop",
  clientId: "kestrel-co",
  customer: "kestrel",
  host: "MacBook",
  status: "running",
  note: "Moving the yard alerts to the new queue",
  refs: ["db:1", "db:7"],
  activity: "shell",
  activityAt: ago(1),
  activityCounts: { reading: 4, editing: 2, shell: 6 },
  contextTokens: 76000,
  session: {
    state: "busy",
    since: ago(40),
    activity: { startedAt: ago(40), lastCallAt: ago(1), toolCalls: 18 },
  },
  herdr: [holdingTerminal],
};

/** An agent outside Herdr, which Atlas reaches only through its client. */
export const deskAgent: AgentRecord = {
  id: "ops-desk",
  name: "Ops Desk",
  clientId: "kestrel-co",
  customer: "kestrel",
  host: "Mac mini",
  status: "running",
  note: "Moving the depot alerts to the new queue",
  session: { state: "busy", since: ago(10) },
};

/** The stories' system names, by key. */
export const systemName = (key: string) =>
  ({ kestrel: "Kestrel Freight", halcyon: "Halcyon Labs" })[key] ?? key;
