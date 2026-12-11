import { type AtlasAgent, matchAgent } from "./plan";

/** A Herdr terminal address: `t7`, a name, or `machine/t7`. */
const ADDRESS =
  /^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,63}\/)?[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

/** How a message Herdr typed into a session begins: `<hc from="machine/t7">`. */
const OPENING = /^\s*<hc from="([^"]{1,140})">/;

/** What the log records for a message: never its words, which stay in the sessions. */
export const MESSAGE_NOTE = "A message through Herdr";

/** A Herdr terminal, as `hc get --json` describes it: only the fields that name its session. */
export interface HerdrTerminal {
  title?: unknown;
  name?: unknown;
  labels?: { where?: unknown } | null;
}

/**
 * Which agent sent a message another agent's session received through
 * Herdr, read from the tag Herdr wraps around it. Only the sender's
 * address is kept; the message itself never leaves the session.
 */
export class HerdrMessage {
  /** The sender's terminal address when a prompt is a message through Herdr, or null. */
  static sender(prompt: unknown): string | null {
    if (typeof prompt !== "string") return null;
    const address = OPENING.exec(prompt.slice(0, 200))?.[1];
    return address && ADDRESS.test(address) ? address : null;
  }

  /** What a prompt hook hands its detached copy: the session and the sender, or null when Herdr did not type the prompt. */
  static handover(hook: unknown): Record<string, string> | null {
    const json = hook as Record<string, unknown> | null;
    const sender = HerdrMessage.sender(json?.prompt);
    const session = json?.session_id;
    if (json?.hook_event_name !== "UserPromptSubmit" || !sender) return null;
    if (typeof session !== "string") return null;
    return { hook_event_name: "UserPromptSubmit", session_id: session, sender };
  }

  /** The names a terminal's session may go by: its title, its name, and its Herdr space. */
  static names(terminal: HerdrTerminal | null): string[] {
    if (!terminal) return [];
    const where = terminal.labels?.where;
    const space = typeof where === "string" ? where.split(" / ")[0] : undefined;
    return [terminal.title, terminal.name, space].filter(
      (name): name is string => typeof name === "string" && name.trim() !== "",
    );
  }

  /** The Atlas agent the first of `names` that matches one belongs to. */
  static agent(
    names: readonly string[],
    agents: readonly AtlasAgent[],
  ): AtlasAgent | undefined {
    for (const name of names) {
      const agent = matchAgent(name, agents);
      if (agent) return agent;
    }
    return undefined;
  }

  /** The send_message arguments for a message from one agent to another, or null when there is none to draw. */
  static report(
    from: AtlasAgent | undefined,
    to: AtlasAgent | undefined,
  ): Record<string, string> | null {
    if (!from || !to || from.id === to.id) return null;
    return { from: from.id, to: to.id, text: MESSAGE_NOTE };
  }
}
