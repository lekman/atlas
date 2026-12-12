import type { Clock } from "../../core/types";
import type { PythonDict } from "../python-values";
import type { ReleaseCheck } from "../types";
import { ReleaseJudge } from "./release-judge";
import { SerialWork } from "./serial-work";

const CACHE_SECONDS = 90;

/**
 * `release_status`: the release report, kept for 90 seconds. Calls that
 * come while one runs wait for it and share its report.
 */
export class ReleaseStatus {
  private readonly serial = new SerialWork();
  private cached: { at: number; value: PythonDict } | null = null;

  /**
   * @param check runs release_state.py
   * @param clock the cache's age and the report's checkedAt
   */
  constructor(
    private readonly check: ReleaseCheck,
    private readonly clock: Clock,
  ) {}

  /** The report: the one kept, when it is under 90 seconds old, or a new one. */
  report(): Promise<PythonDict> {
    return this.serial.run(async () => {
      if (this.cached && this.seconds() - this.cached.at < CACHE_SECONDS)
        return this.cached.value;
      const value = ReleaseJudge.report(
        await this.check.run(),
        this.clock.now(),
      );
      this.cached = { at: this.seconds(), value };
      return value;
    });
  }

  private seconds(): number {
    return this.clock.now().getTime() / 1000;
  }
}
