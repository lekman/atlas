// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * Invented agents and Herdr terminals for the console's specs, in the
 * fixtures' world: Kestrel Freight's depot work, and one Herdr space no
 * Atlas agent is named after.
 */
import {
  type AgentRecord,
  HERDR_SYSTEM,
  type HerdrTerminal,
} from "@atlas/ui/console";

/** A live terminal, idle unless told otherwise. */
export const terminal = (
  address: string,
  more: Partial<HerdrTerminal> = {},
): HerdrTerminal => ({
  address,
  machine: "server",
  terminal: address.split("/")[1] ?? null,
  agent: "claude-code",
  folder: "depot",
  cwd: "/work/depot",
  state: "live",
  status: "idle",
  where: null,
  space: null,
  tab: "1",
  turn: 1,
  ...more,
});

/** An agent of Kestrel Freight's, with no terminal unless told otherwise. */
export const agent = (
  id: string,
  more: Partial<AgentRecord> = {},
): AgentRecord => ({
  id,
  name: id
    .split("-")
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" "),
  clientId: "kestrel-co",
  customer: "kestrel",
  host: "Mac mini",
  status: "running",
  note: "Moving the depot alerts",
  ...more,
});

/** A terminal paused on a question. */
export const blocked = terminal("server/t2", {
  status: "blocked",
  blocked: {
    kind: "question",
    message: "answer: Which queue first?",
    question: "Which queue first?",
    options: ["Depot", "Yard"],
  },
});

/** A terminal that finished its turn with items for the reader. */
export const holding = terminal("laptop/t5", {
  status: "done",
  lastSaid: {
    at: "2026-10-19T08:45:00Z",
    text: "Moved the yard alerts.\n\n**To do**\n1. Approve the yard queue change.",
  },
});

/** Herdr's own group, for a space no Atlas agent is named after. */
export const herdrSpace = agent("herdr:scratch", {
  name: "Scratch",
  customer: HERDR_SYSTEM,
  clientId: null,
});
