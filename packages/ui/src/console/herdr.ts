import { herdrAsks, lastParagraph, type HerdrAsks } from "./herdr-asks";
import { AGENT_STATE_WORDS, agentState, type AgentRecord } from "./agent-state";

/** Why a Herdr terminal waits, as the host read it with `hc get`. */
export interface HerdrBlocked {
  /** "question" for a question to answer, "permission" for a permission prompt. */
  kind: string | null;
  /** The status line Herdr shows, such as "answer: Which colour? (Red · Blue)". */
  message: string | null;
  /** The question itself, when the agent asks one. */
  question?: string;
  /** The question's choices, when it lists them. */
  options?: string[];
  /** Why the host could not read the reason. */
  error?: string;
}

/** One terminal as the dashboard host's `herdr_agents` tool reads it. */
export interface HerdrTerminal {
  /** Machine and terminal, such as "server/t8". */
  address: string;
  machine: string | null;
  terminal: string | null;
  /** The program Herdr recognised, such as "claude-code", or null for a shell. */
  agent: string | null;
  folder: string | null;
  cwd: string | null;
  /** "live" while the terminal runs. */
  state: string | null;
  /** What the agent is doing: working, idle, blocked or done. */
  status: string | null;
  /** The space and tab, such as "Atlas / 1". */
  where: string | null;
  /** The space's name, which is the session's name. */
  space: string | null;
  tab: string | null;
  /** How many turns the agent has taken. */
  turn: number | null;
  /** Why it waits, when its status is blocked. */
  blocked?: HerdrBlocked;
  /** What the agent said last, when its status is done and nothing was typed after. */
  lastSaid?: { at: string; text: string } | null;
}

/** One step of the Claude conversation behind a terminal, as `herdr_thread` reads it. */
export interface HerdrEntry {
  /** user: what was typed; assistant: what Claude said; tool: a tool call; summary: an away summary. */
  role: "user" | "assistant" | "tool" | "summary" | string;
  at: string;
  text: string;
  /** The tool's name, for a tool call. */
  tool?: string;
}

export interface HerdrThreadDoc {
  address: string;
  entries: HerdrEntry[];
  fetchedAt?: string;
}

/** The host's answer, or null when it isn't one. */
export function readHerdrThread(value: unknown): HerdrThreadDoc | null {
  if (typeof value !== "object" || value === null) return null;
  const doc = value as Partial<HerdrThreadDoc>;
  if (typeof doc.address !== "string" || !Array.isArray(doc.entries))
    return null;
  return {
    address: doc.address,
    entries: doc.entries.filter(
      (e): e is HerdrEntry =>
        typeof e === "object" &&
        e !== null &&
        typeof (e as HerdrEntry).role === "string" &&
        typeof (e as HerdrEntry).at === "string" &&
        typeof (e as HerdrEntry).text === "string",
    ),
    ...(doc.fetchedAt ? { fetchedAt: doc.fetchedAt } : {}),
  };
}

export interface HerdrDoc {
  /** This computer's machine name in Herdr. */
  local: string | null;
  machines: Array<{ name: string; state: string }>;
  terminals: HerdrTerminal[];
  fetchedAt?: string;
}

/** The host's answer, or null when it isn't one. */
export function readHerdr(value: unknown): HerdrDoc | null {
  if (typeof value !== "object" || value === null) return null;
  const doc = value as Partial<HerdrDoc>;
  if (!Array.isArray(doc.terminals)) return null;
  return {
    local: typeof doc.local === "string" ? doc.local : null,
    machines: Array.isArray(doc.machines) ? doc.machines : [],
    terminals: doc.terminals.filter(
      (t): t is HerdrTerminal =>
        typeof t === "object" &&
        t !== null &&
        typeof (t as HerdrTerminal).address === "string",
    ),
    ...(doc.fetchedAt ? { fetchedAt: doc.fetchedAt } : {}),
  };
}

/** Herdr's status in a word, as the chip shows it. */
export function herdrStatusWord(terminal: HerdrTerminal): string {
  if (terminal.state && terminal.state !== "live") return "Finished";
  switch (terminal.status) {
    case "working":
      return "Working";
    case "blocked":
      return "Blocked";
    case "idle":
      return "Idle";
    case "done":
      return "Done";
    default:
      return terminal.status
        ? terminal.status[0]!.toUpperCase() + terminal.status.slice(1)
        : "Unknown";
  }
}

/** Why a blocked terminal waits, in a few words. */
export function herdrReason(blocked: HerdrBlocked): string {
  switch (blocked.kind) {
    case "question":
      return "Question";
    case "permission":
      return "Permission prompt";
    default:
      return blocked.kind
        ? blocked.kind[0]!.toUpperCase() + blocked.kind.slice(1)
        : "Waiting";
  }
}

/** What a finished terminal's last message asks of the reader, or null. */
export function herdrDoneAsks(terminal: HerdrTerminal): HerdrAsks | null {
  return terminal.status === "done" ? herdrAsks(terminal.lastSaid?.text) : null;
}

/**
 * Whether a terminal waits on the reader: blocked on a question or a
 * prompt, or done with a message that asks something of them.
 */
export function herdrWaits(terminal: HerdrTerminal): boolean {
  return terminal.status === "blocked" || herdrDoneAsks(terminal) !== null;
}

/** Why a terminal waits on the reader, on one line, or null when it doesn't. */
export function herdrWaitLine(terminal: HerdrTerminal): string | null {
  const asks = herdrDoneAsks(terminal);
  if (asks) return `Holding · ${asks.title}: ${asks.items.join(" · ")}`;
  if (terminal.status !== "blocked") return null;
  const blocked = terminal.blocked ?? { kind: null, message: null };
  const what = blocked.question ?? blocked.message ?? blocked.error;
  return what ? `${herdrReason(blocked)}: ${what}` : herdrReason(blocked);
}

const isLiveTerminal = (t: HerdrTerminal) => !t.state || t.state === "live";

/** The terminals still running, those waiting on the reader first, then the working. */
export function herdrLive(agent: AgentRecord): HerdrTerminal[] {
  const rank = (t: HerdrTerminal) =>
    herdrWaits(t) ? 0 : t.status === "working" ? 1 : 2;
  return (agent.herdr ?? [])
    .filter(isLiveTerminal)
    .sort((a, b) => rank(a) - rank(b) || a.address.localeCompare(b.address));
}

const normal = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

/** "Mac mini" and "mac-mini" are the same machine. */
const sameMachine = (host: string, machine: string | null) =>
  !!machine &&
  normal(host).replace(/[^a-z0-9]/g, "") ===
    machine.replace(/[^a-z0-9]/gi, "").toLowerCase();

/** The group a terminal shows under when no Atlas agent has its name. */
export const HERDR_SYSTEM = "Herdr";

/**
 * Every Atlas agent with the Herdr terminals that run it, and one more agent
 * for each Herdr space no Atlas agent is named after.
 *
 * A Herdr space is named after its session, so a terminal joins the Atlas
 * agent of the same name, ignoring case and spacing. A space can hold more
 * than one terminal, and each one stays apart by its address. When two Atlas
 * agents share the name, each terminal joins the one on its machine, else
 * the one that is not offline, else the first. Plain shells, which
 * Herdr recognises no agent in, are left out.
 */
export function withHerdr(
  agents: readonly AgentRecord[],
  terminals: readonly HerdrTerminal[],
): AgentRecord[] {
  const spaces = new Map<string, HerdrTerminal[]>();
  for (const t of terminals) {
    if (!t.agent) continue;
    const name = t.space ?? t.folder ?? t.address;
    const key = normal(name);
    spaces.set(key, [...(spaces.get(key) ?? []), t]);
  }
  const joined = new Map<string, HerdrTerminal[]>();
  const extra: AgentRecord[] = [];
  for (const [key, list] of spaces) {
    const named = agents.filter((a) => normal(a.name) === key);
    if (!named.length) {
      const first = list[0]!;
      extra.push({
        // The space's name, so the row keeps its id when one of its terminals closes.
        id: `herdr:${key}`,
        name: first.space ?? first.folder ?? first.address,
        clientId: null,
        customer: HERDR_SYSTEM,
        host: first.machine ?? "",
        status: "idle",
        note: "",
        herdr: list,
      });
      continue;
    }
    // Each terminal picks its own agent, so terminals of one space on two
    // machines can join two agents of that name.
    for (const t of list) {
      const pick =
        named.find((a) => sameMachine(a.host, t.machine)) ??
        named.find((a) => agentState(a) !== "offline") ??
        named[0]!;
      joined.set(pick.id, [...(joined.get(pick.id) ?? []), t]);
    }
  }
  return [
    ...agents.map((a) => {
      const list = joined.get(a.id);
      return list ? { ...a, herdr: list } : a;
    }),
    ...extra,
  ];
}

/**
 * The word for what an agent is doing. With a running Herdr terminal it is
 * the word for the terminal that matters most. Question: paused mid-turn
 * on a question (Permission for a permission prompt), answered in the
 * prompt. Holding (a holding pattern): the turn is done but its last
 * message hands the reader something to do, answered with a new message. Otherwise Herdr's own
 * word: Working, Done or Idle.
 */
export function agentWord(agent: AgentRecord): {
  word: string;
  tone: "moving" | "blocked" | "waiting" | "done";
} {
  const lead = herdrLive(agent)[0];
  if (lead)
    return lead.status === "blocked"
      ? {
          word: lead.blocked?.kind === "permission" ? "Permission" : "Question",
          tone: "blocked",
        }
      : herdrWaits(lead)
        ? { word: "Holding", tone: "blocked" }
        : lead.status === "working"
          ? { word: "Working", tone: "moving" }
          : lead.status === "done"
            ? { word: "Done", tone: "done" }
            : { word: herdrStatusWord(lead), tone: "waiting" };
  const state = agentState(agent);
  return {
    word: AGENT_STATE_WORDS[state],
    tone:
      state === "working"
        ? "moving"
        : state === "waiting"
          ? "blocked"
          : "waiting",
  };
}

/**
 * Atlas's note on an agent. With a running Herdr terminal, the lines that
 * only repeat Atlas's view of the session ("Session offline", "Session
 * idle") are dropped, because Herdr's status says it better. A finished
 * turn shows the last paragraph of what the agent said.
 */
export function agentNote(agent: AgentRecord): string {
  const lead = herdrLive(agent)[0];
  if (!lead) return agent.note;
  // A finished turn's own last words say more than Atlas's note.
  if (lead.status === "done" && lead.lastSaid?.text)
    return lastParagraph(lead.lastSaid.text);
  return /^session (offline|idle|busy|waiting|limited)\b/i.test(
    agent.note.trim(),
  )
    ? ""
    : agent.note;
}

/**
 * Whether an agent speaks for its group: it carries the group's own name,
 * by key or as the page names the group, like Halcyon Labs in Halcyon Labs.
 */
export function isOrchestrator(agent: AgentRecord, groupName: string): boolean {
  const name = normal(agent.name);
  return name === normal(agent.customer) || name === normal(groupName);
}
