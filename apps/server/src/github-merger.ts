/** The GitHub command line that merges a pull request for the dispatcher. */
import type { Merger } from "./dispatcher";

/** Runs a command and gives its exit code. Tests pass their own. */
export type CommandRunner = (
  argumentsList: string[],
) => Promise<{ exitCode: number }>;

const runCommand: CommandRunner = async (argumentsList) => {
  const child = Bun.spawn(argumentsList, {
    stdin: "ignore",
    stdout: "ignore",
    stderr: "ignore",
    timeout: 60_000,
  });
  return { exitCode: await child.exited };
};

/**
 * Merges through the GitHub command line, signed in as the account that
 * owns the pull request. `--match-head-commit` makes GitHub refuse the
 * merge when the head moved since the approval and the green checks were
 * seen. The command's output is not read, so nothing it prints is kept.
 */
export function githubCommandLineMerger(
  command = "gh",
  run: CommandRunner = runCommand,
): Merger {
  return {
    async merge({ repository, number, sha, method }) {
      const { exitCode } = await run([
        command,
        "pr",
        "merge",
        String(number),
        "--repo",
        repository,
        `--${method}`,
        "--match-head-commit",
        sha,
      ]);
      if (exitCode !== 0)
        throw new Error(`the GitHub command line exited with ${exitCode}`);
    },
  };
}
