import {
  PythonValues,
  type ReleaseCheck,
  type ReleaseRun,
} from "@atlas/dashboard-host";
import { Processes } from "../core/processes";

/**
 * The bridge to release_state.py, which is configuration in the
 * configuration folder and may name clients, so it is run, never read. It
 * reads every repository with 8 threads, as the Python host did, and prints
 * what it read as JSON on the standard output it keeps for itself. The
 * judging is TypeScript.
 */
const BRIDGE = `
import json, sys
from concurrent.futures import ThreadPoolExecutor
out, sys.stdout = sys.stdout, sys.stderr
sys.path.insert(0, sys.argv[1])
try:
    import release_state as rs
    branch = rs.release_branch()
    def read(e):
        try:
            return rs.read_repo(e, branch, False)
        except Exception as ex:
            return {"repo": e.get("repo", "?"), "error": str(ex)[:200], "envs": {"staging": None}}
    with ThreadPoolExecutor(max_workers=8) as pool:
        rows = list(pool.map(read, rs.matrix()))
    judged = lambda r: ("staging" in r["envs"] or "production" in r["envs"]) and "error" not in r
    drift = [rs.drift(r) if judged(r) else None for r in rows]
    answer = {"branch": branch, "rows": rows, "drift": drift}
except Exception as ex:
    answer, code = {"error": str(ex)}, 1
else:
    code = 0
out.write(json.dumps(answer, default=str))
sys.exit(code)
`;

/** A day: the release check had no time limit in the Python host. */
const NO_LIMIT_SECONDS = 86_400;

/** The release check, run by Apple's Python with the configuration folder on its import path. */
export class ReleaseBridge implements ReleaseCheck {
  /**
   * @param configurationFolder the folder release_state.py is in (DASHBOARD_HOME)
   * @param searchPath the PATH the check runs gh with
   * @param environment the environment the check runs with
   * @param python the Python to run it with
   */
  constructor(
    private readonly configurationFolder: string,
    private readonly searchPath: string,
    private readonly environment: Record<string, string | undefined>,
    private readonly python = "/usr/bin/python3",
  ) {}

  /** Runs the check. Rejects with the check's own error message. */
  async run(): Promise<ReleaseRun> {
    const done = await Processes.run(
      [this.python, "-B", "-c", BRIDGE, this.configurationFolder],
      {
        timeoutSeconds: NO_LIMIT_SECONDS,
        folder: this.configurationFolder,
        environment: { ...this.environment, PATH: this.searchPath },
      },
    );
    let answer: unknown;
    try {
      answer = JSON.parse(new TextDecoder().decode(done.stdout));
    } catch (error) {
      throw new Error(`the release check stopped (exit ${done.exitCode})`, {
        cause: error,
      });
    }
    if (done.exitCode !== 0)
      throw new Error(
        PythonValues.text(PythonValues.get(answer, "error")) ||
          "the release check failed",
      );
    return answer as ReleaseRun;
  }
}
