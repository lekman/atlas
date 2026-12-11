import { Times } from "../../core/times";
import { type PythonDict, PythonValues } from "../python-values";
import type { ReleaseRun } from "../types";

const ENVIRONMENTS = ["development", "staging", "production"];

/**
 * The release report judged from what release_state.py read: each
 * repository's environments against their heads, synced or drifted.
 */
export class ReleaseJudge {
  /** One environment against its head (main for development, the release branch otherwise). */
  static environmentState(info: unknown): string | null {
    if (info === null || info === undefined) return null;
    const state = PythonValues.get(info, "state");
    if (state === "in_progress" || state === "queued" || state === "pending")
      return "deploying";
    if (state === "failure" || state === "error") return "failed";
    const deployed = PythonValues.get(info, "deployed");
    if (!PythonValues.truthy(deployed)) return "none";
    const head = PythonValues.get(info, "head");
    return PythonValues.truthy(head) && deployed === head ? "ok" : "behind";
  }

  /**
   * {branch, checkedAt, total, synced, drifted}. A repository drifts when an
   * environment is not on its head, or it has no release; main running
   * ahead of the release branch alone is not drift.
   */
  static report(run: ReleaseRun, now: Date): PythonDict {
    const judged: [PythonDict, string[] | null][] = [];
    run.rows.forEach((row, index) => {
      const environments = PythonValues.item(row, "envs") as PythonDict;
      if (
        Object.hasOwn(environments, "staging") ||
        Object.hasOwn(environments, "production")
      )
        judged.push([row, run.drift[index] ?? null]);
    });
    const drifted: PythonDict[] = [];
    let synced = 0;
    for (const [row, drift] of judged) {
      const repository = PythonValues.item(row, "repo");
      if (Object.hasOwn(row, "error")) {
        const reasons = [`could not read: ${PythonValues.str(row.error)}`];
        drifted.push({ repo: repository, reasons, envs: {} });
        continue;
      }
      const environments = row.envs as PythonDict;
      const states: PythonDict = {};
      for (const name of ENVIRONMENTS)
        if (Object.hasOwn(environments, name))
          states[name] = ReleaseJudge.environmentState(environments[name]);
      const reasons = (drift ?? []).filter(
        (reason) => !reason.startsWith("main is "),
      );
      const release = PythonValues.item(row, "release");
      if (
        release === null ||
        Object.values(states).some((state) => state !== "ok")
      )
        drifted.push({ repo: repository, reasons, envs: states });
      else synced++;
    }
    drifted.sort((a, b) => ReleaseJudge.compare(a.repo, b.repo));
    return {
      branch: run.branch,
      checkedAt: Times.isoSeconds(now),
      total: judged.length,
      synced,
      drifted,
    };
  }

  private static compare(a: unknown, b: unknown): number {
    const left = String(a);
    const right = String(b);
    return left < right ? -1 : left > right ? 1 : 0;
  }
}
