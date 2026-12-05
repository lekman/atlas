/**
 * How often the Terminal view reads an agent's terminal.
 *
 * Claude desktop lets one artifact make 30 calls a minute to local MCP
 * servers, as a bucket of 30 that refills one call every two seconds, and
 * refuses the rest with `rate_limited` (its `mcpCallsPerMinute`, 30 by
 * default, in the app of December 2026; its log shows each refusal under
 * `[ArtifactHostTools]`). Every tool on the page shares that budget. A read
 * every 1.5 seconds would be 40 a minute, more than the whole budget, and
 * once the bucket is empty the map, the agent list and the terminal are
 * refused in turn. The other reads on the Agents page take about 12 calls
 * a minute.
 *
 * So the screen is read every 1.5 seconds only for the first 12 seconds
 * after the view opens or a line is sent, while an answer is likely, and
 * every 5 seconds after that (12 a minute). After a failure the wait
 * doubles, up to 30 seconds, and the first good read brings it back.
 */
export class ScreenPace {
  /** The wait between reads just after the view opens or a line is sent, in milliseconds. */
  static readonly EVERY = 1500;
  /** The wait between reads the rest of the time, in milliseconds. */
  static readonly QUIET = 5000;
  /** How long reads stay at `EVERY` after the view opens or a line is sent, in milliseconds. */
  static readonly LIVELY = 12000;
  /** The longest wait after failures, in milliseconds. */
  static readonly LONGEST = 30000;

  /**
   * The wait before the next read, after this many failures in a row,
   * `lively` while the view has just opened or a line was just sent.
   */
  static delay(failures: number, lively = true): number {
    const base = lively ? ScreenPace.EVERY : ScreenPace.QUIET;
    return Math.min(ScreenPace.LONGEST, base * 2 ** failures);
  }
}
