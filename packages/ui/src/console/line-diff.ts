// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/** One line of a diff: in both texts, only in the new one, or only in the old one. */
export interface DiffLine {
  kind: "same" | "added" | "removed";
  text: string;
}

/** A row the chat draws: a line of the diff, or a run of unchanged lines left out. */
export type DiffRow = DiffLine | { kind: "skipped"; count: number };

/** How many lines a diff adds and removes. */
export interface DiffCounts {
  added: number;
  removed: number;
}

/** A text as lines. A newline at the end is an empty last line unless both texts end in one (`trim`), so adding or removing it shows. */
const linesOf = (text: string, trim: boolean): string[] =>
  text === "" ? [] : (trim ? text.slice(0, -1) : text).split("\n");

/**
 * The difference between two texts, line by line, as a unified diff shows
 * it. The diff is Eugene Myers' shortest edit script (1986), which finds
 * the fewest lines to add and remove: it walks one diagonal of the edit
 * graph per step and keeps each step's furthest reach, then walks back
 * from the end to read the edit. Past `MAX_STEPS` steps the two texts
 * share almost nothing, so the old text is shown removed and the new one
 * added, and the work stays bounded.
 */
export class LineDiff {
  /** The most edit steps the diff takes before it gives up looking for a shorter edit. */
  static readonly MAX_STEPS = 1000;

  /** Every line of both texts in order: unchanged, removed, then added where they differ. */
  static lines(before: string, after: string): DiffLine[] {
    const trim = before.endsWith("\n") && after.endsWith("\n");
    const a = linesOf(before, trim);
    const b = linesOf(after, trim);
    const trace = LineDiff.trace(a, b);
    if (!trace)
      return [
        ...a.map((text) => ({ kind: "removed" as const, text })),
        ...b.map((text) => ({ kind: "added" as const, text })),
      ];
    return LineDiff.walkBack(trace, a, b);
  }

  /**
   * The furthest reach on each diagonal before each step, until the end of
   * both texts is reached; null past `MAX_STEPS`. Diagonal k holds the
   * points where x - y = k. Step d's copy keeps diagonals -(d + 1) to
   * d + 1 at k + d + 1, so 1,000 steps take about 4 MB for any texts.
   */
  static trace(
    a: readonly string[],
    b: readonly string[],
  ): Int32Array[] | null {
    const n = a.length;
    const m = b.length;
    const offset = n + m + 1;
    const reach = new Int32Array(2 * offset + 1);
    const trace: Int32Array[] = [];
    for (let d = 0; d <= Math.min(n + m, LineDiff.MAX_STEPS); d++) {
      trace.push(reach.slice(offset - d - 1, offset + d + 2));
      for (let k = -d; k <= d; k += 2) {
        const down = LineDiff.down(reach, offset, k, d);
        let x = down ? reach[offset + k + 1]! : reach[offset + k - 1]! + 1;
        let y = x - k;
        while (x < n && y < m && a[x] === b[y]) {
          x++;
          y++;
        }
        reach[offset + k] = x;
        if (x >= n && y >= m) return trace;
      }
    }
    return null;
  }

  /** Whether step `d` reaches diagonal `k` from the one above it (a line added), not the one beside it (a line removed). */
  static down(reach: Int32Array, offset: number, k: number, d: number) {
    return (
      k === -d || (k !== d && reach[offset + k - 1]! < reach[offset + k + 1]!)
    );
  }

  /** The edit read back from the end of both texts to their start. */
  static walkBack(
    trace: readonly Int32Array[],
    a: readonly string[],
    b: readonly string[],
  ): DiffLine[] {
    const out: DiffLine[] = [];
    let x = a.length;
    let y = b.length;
    for (let d = trace.length - 1; d >= 0; d--) {
      const reach = trace[d]!;
      const offset = d + 1;
      const k = x - y;
      const previousK = LineDiff.down(reach, offset, k, d) ? k + 1 : k - 1;
      const previousX = reach[offset + previousK]!;
      const previousY = previousX - previousK;
      while (x > previousX && y > previousY) {
        out.push({ kind: "same", text: a[x - 1]! });
        x--;
        y--;
      }
      if (d > 0)
        out.push(
          x === previousX
            ? { kind: "added", text: b[previousY]! }
            : { kind: "removed", text: a[previousX]! },
        );
      x = previousX;
      y = previousY;
    }
    return out.reverse();
  }

  /**
   * The rows to draw: every changed line with up to `context` unchanged
   * lines on each side, and each longer run of unchanged lines as one
   * skipped row that says how many were left out.
   */
  static rows(lines: readonly DiffLine[], context = 3): DiffRow[] {
    const near = lines.map(() => false);
    lines.forEach((line, i) => {
      if (line.kind === "same") return;
      const last = Math.min(lines.length - 1, i + context);
      for (let j = Math.max(0, i - context); j <= last; j++) near[j] = true;
    });
    const rows: DiffRow[] = [];
    let skipped = 0;
    lines.forEach((line, i) => {
      if (near[i]) {
        if (skipped) rows.push({ kind: "skipped", count: skipped });
        skipped = 0;
        rows.push(line);
      } else skipped++;
    });
    if (skipped) rows.push({ kind: "skipped", count: skipped });
    return rows;
  }

  /** How many lines are added and removed. */
  static counts(lines: readonly DiffLine[]): DiffCounts {
    const count = (kind: string) => lines.filter((l) => l.kind === kind).length;
    return { added: count("added"), removed: count("removed") };
  }
}
