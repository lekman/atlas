/**
 * Asks GitHub's GraphQL API through the GitHub command line, signed in as
 * the account gh-events reads an owner with. A token lives only in the
 * environment of the one command that needs it, and is never logged or
 * kept past a few minutes.
 */

/** What a command printed, and how it ended. Tests pass their own runner. */
export type GithubCommandRunner = (
  argumentsList: string[],
  environment: Record<string, string>,
) => Promise<{ exitCode: number; stdout: string }>;

/** Answers a query as one account, or as gh's own account for null: the answer's `data`. */
export type GraphqlAsk = (
  query: string,
  login: string | null,
) => Promise<unknown>;

const runCommand: GithubCommandRunner = async (argumentsList, environment) => {
  const child = Bun.spawn(argumentsList, {
    stdin: "ignore",
    stdout: "pipe",
    stderr: "ignore",
    env: { ...process.env, ...environment },
    timeout: 20_000,
  });
  const stdout = await new Response(child.stdout).text();
  return { exitCode: await child.exited, stdout };
};

/** How long a token read with `gh auth token` is kept. */
const TOKEN_MILLISECONDS = 5 * 60_000;

/** GitHub's GraphQL API through the command line. */
export class GithubGraphql {
  private readonly tokens = new Map<string, { token: string; at: number }>();

  /**
   * @param command the GitHub command line
   * @param run runs one command
   * @param now the time, for the token's age
   */
  constructor(
    private readonly command: string,
    private readonly run: GithubCommandRunner = runCommand,
    private readonly now: () => number = Date.now,
  ) {}

  /**
   * The answer's `data`. GitHub answers a repository or a number it cannot
   * find with a NOT_FOUND error beside the data of the others, and the
   * command line then exits with 1, so that data is read. Any other error
   * leaves a part unanswered, so the whole answer counts as a failure:
   * otherwise a bare name could match only the owners that answered.
   */
  readonly ask: GraphqlAsk = async (query, login) => {
    const environment: Record<string, string> = login
      ? { GH_TOKEN: await this.token(login) }
      : {};
    const { stdout } = await this.run(
      [this.command, "api", "graphql", "-f", `query=${query}`],
      environment,
    );
    let answer: unknown;
    try {
      answer = JSON.parse(stdout);
    } catch (error) {
      throw new Error("GitHub did not answer", { cause: error });
    }
    const { data, errors } = (answer ?? {}) as {
      data?: unknown;
      errors?: unknown;
    };
    if (typeof data !== "object" || data === null)
      throw new Error("GitHub did not answer");
    if (!GithubGraphql.onlyNotFound(errors))
      throw new Error("GitHub did not answer every part");
    return data;
  };

  /** Whether GitHub's errors, if any, all say that something does not exist. */
  private static onlyNotFound(errors: unknown): boolean {
    if (errors === undefined) return true;
    return (
      Array.isArray(errors) &&
      errors.every(
        (error) => (error as { type?: unknown } | null)?.type === "NOT_FOUND",
      )
    );
  }

  /** The account's token, read once in a while with `gh auth token`. */
  private async token(login: string): Promise<string> {
    const kept = this.tokens.get(login);
    if (kept && this.now() - kept.at < TOKEN_MILLISECONDS) return kept.token;
    const { exitCode, stdout } = await this.run(
      [this.command, "auth", "token", "--user", login],
      {},
    );
    const token = stdout.trim();
    if (exitCode !== 0 || !token)
      throw new Error(`GitHub's command line has no token for ${login}`);
    this.tokens.set(login, { token, at: this.now() });
    return token;
  }
}
