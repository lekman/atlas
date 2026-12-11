import {
  type GitHub,
  type GitHubRun,
  PythonValues,
} from "@atlas/dashboard-host";
import { Processes } from "../core/processes";

/** GitHub through `gh api graphql`, found on the PATH the host sets. */
export class GitHubCli implements GitHub {
  /**
   * @param searchPath the PATH gh is found on ("/opt/homebrew/bin:/usr/local/bin:" before the rest)
   * @param environment the environment gh runs with, for its sign-in
   */
  constructor(
    private readonly searchPath: string,
    private readonly environment: Record<string, string | undefined>,
  ) {}

  /** `gh api graphql <args>`. Rejects with Python's words when gh is missing or runs too long. */
  async graphql(
    args: readonly string[],
    timeoutSeconds: number,
  ): Promise<GitHubRun> {
    const command = ["gh", "api", "graphql", ...args];
    const gh = Bun.which("gh", { PATH: this.searchPath });
    if (!gh) throw new Error("[Errno 2] No such file or directory: 'gh'");
    const done = await Processes.run([gh, ...command.slice(1)], {
      timeoutSeconds,
      environment: { ...this.environment, PATH: this.searchPath },
    });
    if (done.timedOut)
      throw new Error(
        `Command '${PythonValues.repr(command)}' timed out after ${timeoutSeconds} seconds`,
      );
    const decoder = new TextDecoder();
    return {
      exitCode: done.exitCode,
      stdout: decoder.decode(done.stdout),
      stderr: decoder.decode(done.stderr),
    };
  }
}
