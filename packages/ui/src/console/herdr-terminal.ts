// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
/** Why a Herdr terminal waits, as the host read it with `hc get`. */
export interface HerdrBlocked {
  /** "question" for a question to answer, "permission" for a permission prompt. */
  kind: string | null;
  /** The status line Herdr shows, such as "answer: Which colour? (Red · Blue)". */
  message: string | null;
  /** The question itself, when the agent asks one. */
  question?: string;
  /** The question's choices, when it lists them; a permission prompt's rows, as its screen shows them. */
  options?: string[];
  /** Every question of the waiting AskUserQuestion call, as the host read them from the transcript. */
  questions?: unknown[] | null;
  /** The permission prompt's row that takes the person's own words, or null when it has none. */
  otherOption?: string | null;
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

/** The dashboard host's answer to `herdr_agents`: the machines and every terminal on them. */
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
