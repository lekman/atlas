import { type JsonObject, PythonValue } from "./python-value";

/**
 * Herdr's own events (`hc events --json`) as the console's changes: only a
 * terminal's state, its status, and what a blocked one asks count.
 */
export class EventDigest {
  /**
   * What the console shows of each terminal, to tell a change worth a new
   * read from a screen update. Two digests are equal when the console would
   * show the same.
   */
  static statusDigest(terminals: readonly unknown[]): string {
    const rows: unknown[][] = [];
    for (const terminal of terminals) {
      if (!PythonValue.isDict(terminal)) continue;
      const status = PythonValue.isDict(terminal.status) ? terminal.status : {};
      const blocked = status.state === "blocked";
      rows.push([
        PythonValue.str(terminal.address),
        terminal.state ?? null,
        status.state ?? null,
        blocked ? (status.msg ?? null) : null,
      ]);
    }
    rows.sort((a, b) => {
      const left = String(a[0]);
      const right = String(b[0]);
      return left < right ? -1 : left > right ? 1 : 0;
    });
    return JSON.stringify(rows);
  }

  /**
   * Brings `seen` (address to terminal facts) up to date with one line of
   * `hc events`: the snapshot it starts with ({terminals: [...]}), or a
   * change ({method: "event", params: {terminal, type, data}}). Returns
   * whether it was one of the two.
   */
  static applyEvent(event: JsonObject, seen: Map<string, JsonObject>): boolean {
    if (Array.isArray(event.terminals)) {
      seen.clear();
      for (const terminal of event.terminals)
        if (
          PythonValue.isDict(terminal) &&
          PythonValue.truthy(terminal.address)
        )
          seen.set(PythonValue.str(terminal.address), { ...terminal });
      return true;
    }
    const params = event.method === "event" ? event.params : null;
    if (!PythonValue.isDict(params) || !PythonValue.truthy(params.terminal))
      return false;
    const address = PythonValue.str(params.terminal);
    const data = PythonValue.isDict(params.data) ? params.data : {};
    let terminal = seen.get(address);
    if (!terminal) {
      terminal = { address };
      seen.set(address, terminal);
    }
    if (PythonValue.isDict(data.status)) terminal.status = data.status;
    if (typeof data.state === "string" && params.type !== "turn")
      terminal.state = data.state;
    return true;
  }
}
