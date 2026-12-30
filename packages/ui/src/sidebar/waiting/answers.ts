import type { AskOption, WaitingItem } from "./types";

/**
 * The yes and no answers for a closed question the asker gave no options
 * for: once, or for all future asks like it.
 */
export const YES_NO_OPTIONS: readonly AskOption[] = [
  { label: "Yes, and for all future requests", always: true },
  { label: "Yes, once" },
  { label: "No, and for all future requests", always: true },
  { label: "No, once" },
];

const OPEN_QUESTION = /^\s*(which|what|who|whom|whose|when|where|why|how)\b/i;
/** An ask for a go-ahead, which is a yes or no without the question mark. */
const GO_AHEAD =
  /^\s*(your\s+(go|approval|ok|okay|sign-off)|approval\b|approve\b|ok\s+to\b|okay\s+to\b|go\s+ahead\b|confirm\b)/i;

/** How long an answered ask stays hidden while its asker hasn't replied. */
export const ANSWER_GRACE_MS = 10 * 60_000;

/** The choice that removes an ask as redundant; the Commander bridge acts on it itself. */
export const DISMISS_CHOICE = "Dismiss as redundant";

/** The answers an ask offers, and what an ask shows once one was sent. */
export class AskAnswers {
  /** At most four options the asker offered, trimmed, the recommended one first. */
  static options(item: WaitingItem): AskOption[] {
    const seen = new Set<string>();
    const valid = (item.options ?? []).flatMap((o) => {
      const label =
        typeof o?.label === "string" ? o.label.trim().slice(0, 80) : "";
      if (!label || seen.has(label.toLowerCase())) return [];
      seen.add(label.toLowerCase());
      const description =
        typeof o.description === "string"
          ? o.description.trim().slice(0, 300)
          : "";
      return [
        {
          label,
          ...(description ? { description } : {}),
          ...(o.recommended === true ? { recommended: true } : {}),
        },
      ];
    });
    return [
      ...valid.filter((o) => o.recommended),
      ...valid.filter((o) => !o.recommended),
    ].slice(0, 4);
  }

  /**
   * The options the answer form offers: the asker's own, or the yes and no
   * answers when it asked a closed question ("Restart the waiter?") or for
   * a go-ahead ("Your go to import the tickets") without any. An open
   * question ("Which client…?") or a request for a name gets none, so it
   * is answered in your own words.
   */
  static offered(item: WaitingItem, ask: string): AskOption[] {
    const own = AskAnswers.options(item);
    if (own.length) return own;
    const text = ask.trim();
    return (text.endsWith("?") && !OPEN_QUESTION.test(text)) ||
      GO_AHEAD.test(text)
      ? [...YES_NO_OPTIONS]
      : [];
  }

  /**
   * What to do with an ask after an answer was sent: show it as usual when
   * none was sent or sending failed, hide it for ten minutes, then show it
   * again marked late when it is still waiting.
   */
  static view(
    sent: { state: string; requestedAt: string } | null,
    now: Date,
  ): "show" | "hide" | "late" {
    if (!sent || sent.state === "failed" || sent.state === "sending")
      return "show";
    const at = Date.parse(sent.requestedAt);
    if (Number.isNaN(at)) return "show";
    return now.getTime() - at < ANSWER_GRACE_MS ? "hide" : "late";
  }
}

/** At most four options the asker offered, trimmed, the recommended one first. */
export const askOptions = AskAnswers.options;

/** The options the answer form offers; see `AskAnswers.offered`. */
export const answerOptions = AskAnswers.offered;

/** What an ask shows once an answer was sent; see `AskAnswers.view`. */
export const answeredView = AskAnswers.view;
