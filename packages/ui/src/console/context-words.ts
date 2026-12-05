import { contextWindow } from "./Agents/LiveMap";

/**
 * How much context an agent's session holds, in words: "76k of 200k". The
 * window is 200k tokens, or 1M once a session holds more than 200k, as the
 * Live view's ring measures it.
 */
export class ContextWords {
  /** Tokens in thousands, or millions from a million: "76k", "1.2M". */
  static amount(tokens: number): string {
    return tokens >= 1_000_000
      ? `${(tokens / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`
      : `${Math.round(tokens / 1000)}k`;
  }

  /** "76k of 200k", or null when the agent has not reported its context. */
  static of(tokens: number | undefined): string | null {
    if (typeof tokens !== "number" || !Number.isFinite(tokens) || tokens < 0)
      return null;
    return `${ContextWords.amount(tokens)} of ${ContextWords.amount(contextWindow(tokens))}`;
  }
}
