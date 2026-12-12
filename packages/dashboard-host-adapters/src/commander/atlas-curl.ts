import { Processes } from "../core/processes";

/**
 * A GET of Atlas within a deadline for the whole request. curl's --max-time
 * bounds the connection, the headers and the body together, so an answer
 * that keeps sending a little at a time is cut off, which a socket timeout
 * cannot do. -q comes first, so no ~/.curlrc changes the request or its
 * output.
 */
export class AtlasCurl {
  /**
   * @param searchPath the PATH curl is found on
   * @param environment the environment curl runs with
   */
  constructor(
    private readonly searchPath: string,
    private readonly environment: Record<string, string | undefined>,
  ) {}

  /** Atlas's JSON answer at the url ({} for an empty one), within `seconds`. */
  async get(url: string, seconds: number): Promise<unknown> {
    const curl = Bun.which("curl", { PATH: this.searchPath });
    if (!curl) throw new Error("Atlas didn't answer in time");
    const command = [
      curl,
      "-q",
      "-sS",
      "--fail",
      "--max-time",
      String(seconds),
      "-H",
      "Accept: application/json",
      url,
    ];
    let done: Awaited<ReturnType<typeof Processes.run>>;
    try {
      done = await Processes.run(command, {
        timeoutSeconds: seconds + 2,
        environment: { ...this.environment, PATH: this.searchPath },
      });
    } catch (error) {
      throw new Error("Atlas didn't answer in time", { cause: error });
    }
    if (done.timedOut) throw new Error("Atlas didn't answer in time");
    if (done.exitCode !== 0)
      throw new Error(
        `Atlas didn't answer in time or refused (curl exit ${done.exitCode})`,
      );
    try {
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        done.stdout,
      );
      return text ? JSON.parse(text) : {};
    } catch (error) {
      throw new Error("Atlas's answer wasn't JSON", { cause: error });
    }
  }
}
