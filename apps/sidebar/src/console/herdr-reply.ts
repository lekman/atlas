import type { HerdrAnswer } from "@atlas/ui/console";
import type { WaitingItem } from "@atlas/ui/sidebar";

/** One dashboard-host call that answers a Herdr ask. */
export interface HerdrCall {
  tool: "herdr_answer" | "herdr_send";
  args: Record<string, unknown>;
}

/**
 * How a Herdr ask is answered in its terminal. A question is answered in
 * its prompt: the answer form's replies, every question of the call in
 * one go, or one choice or own words. A permission prompt is answered
 * with one of its rows by label, or own words on its row for them; any
 * other ask, a holding agent among them, gets a new message.
 */
export class HerdrReply {
  /** The call that carries this answer, or null for an ask that is not Herdr's. */
  static call(item: WaitingItem, answer: HerdrAnswer): HerdrCall | null {
    if (item.kind !== "herdr" || !item.herdr) return null;
    const { address, mode } = item.herdr;
    const words = answer.text?.trim();
    const question = item.ask ?? "";
    if (mode === "question" && answer.replies?.length)
      return {
        tool: "herdr_answer",
        args: {
          address,
          question,
          answers: answer.replies.map((r) => ({
            question: r.question,
            picks: r.picks,
            ...(r.other.trim() ? { other: r.other.trim() } : {}),
          })),
        },
      };
    if (mode === "question" || mode === "permission")
      return {
        tool: "herdr_answer",
        args: {
          address,
          question,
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
