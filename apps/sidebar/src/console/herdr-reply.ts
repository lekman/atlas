import type { AskAnswer, WaitingItem } from "@atlas/ui/sidebar";

/** One dashboard-host call that answers a Herdr ask. */
export interface HerdrCall {
  tool: "herdr_answer" | "herdr_send";
  args: Record<string, unknown>;
}

/**
 * How a Herdr ask is answered in its terminal. A question is answered in
 * its prompt, and a permission prompt with Approve or Reject; any other
 * ask, a holding agent among them, gets a new message.
 */
export class HerdrReply {
  /** The call that carries this answer, or null for an ask that is not Herdr's. */
  static call(item: WaitingItem, answer: AskAnswer): HerdrCall | null {
    if (item.kind !== "herdr" || !item.herdr) return null;
    const { address, mode } = item.herdr;
    const words = answer.text?.trim();
    if (mode === "question" || mode === "permission")
      return {
        tool: "herdr_answer",
        args: {
          address,
          question: item.ask ?? "",
          ...(answer.choice
            ? { choice: answer.choice }
            : { text: words ?? "" }),
        },
      };
    return {
      tool: "herdr_send",
      args: {
        address,
        text: [answer.choice, words].filter(Boolean).join("\n\n"),
      },
    };
  }
}
