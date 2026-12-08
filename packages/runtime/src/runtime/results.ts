/** Reads what a tool call answered. */

/** The data and the cache time in a tool result. */
export class ToolResults {
  /**
   * The data inside a tool result. The artifact host puts it in `payload`,
   * an MCP result in `structuredContent`; without either, the text content
   * parsed as JSON, or the text itself.
   */
  static data(result: unknown): unknown {
    if (typeof result !== "object" || result === null) return result;
    const { structuredContent, payload, content } = result as {
      structuredContent?: unknown;
      payload?: unknown;
      content?: unknown;
    };
    if (structuredContent !== undefined && structuredContent !== null) {
      return structuredContent;
    }
    if (payload !== undefined) return payload;
    if (!Array.isArray(content)) return result;
    const text = content
      .map((part: unknown) => {
        const value = (part as { text?: unknown } | null)?.text;
        return typeof value === "string" ? value : "";
      })
      .join("");
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }

  /** When the host answered from its cache, the time that answer was stored. */
  static cachedAt(result: unknown): number | null {
    const at = (result as { cache?: { storedAt?: unknown } } | null)?.cache
      ?.storedAt;
    if (typeof at === "number") return at;
    if (typeof at === "string" && !Number.isNaN(Date.parse(at))) {
      return Date.parse(at);
    }
    return null;
  }
}
