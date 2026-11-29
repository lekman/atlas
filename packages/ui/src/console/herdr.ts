import type { AgentRecord } from "./agent-state";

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

/** A blocked terminal's reason and question on one line, or null when it isn't blocked. */
export function herdrWaitLine(terminal: HerdrTerminal): string | null {
  if (terminal.status !== "blocked") return null;
  const blocked = terminal.blocked ?? { kind: null, message: null };
  const what = blocked.question ?? blocked.message ?? blocked.error;
  return what ? `${herdrReason(blocked)}: ${what}` : herdrReason(blocked);
}

const isLiveTerminal = (t: HerdrTerminal) => !t.state || t.state === "live";

/** The terminals still running, the blocked first, then the working. */
export function herdrLive(agent: AgentRecord): HerdrTerminal[] {
  const rank = (t: HerdrTerminal) =>
    t.status === "blocked" ? 0 : t.status === "working" ? 1 : 2;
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
 * agents share the name, the terminals join the one on the same machine,
 * else the one that is not offline, else the first. Plain shells, which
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
    const machine = list[0]!.machine;
    const pick =
      named.find((a) => sameMachine(a.host, machine)) ??
      named.find((a) => a.session?.state !== "offline") ??
      named[0];
    if (pick) {
      joined.set(pick.id, [...(joined.get(pick.id) ?? []), ...list]);
      continue;
    }
    const first = list[0]!;
    extra.push({
      id: `herdr:${first.address}`,
      name: first.space ?? first.folder ?? first.address,
      clientId: null,
      customer: HERDR_SYSTEM,
      host: first.machine ?? "",
      status: "idle",
      note: "",
      herdr: list,
    });
  }
  return [
    ...agents.map((a) => {
      const list = joined.get(a.id);
      return list ? { ...a, herdr: list } : a;
    }),
    ...extra,
  ];
}
