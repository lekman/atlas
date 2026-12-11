import { existsSync } from "node:fs";
import {
  type Hc,
  type HcRun,
  HerdrError,
  HerdrOutput,
  HerdrTimeout,
} from "@atlas/dashboard-host";
import { Processes } from "../core/processes";

/** Where `hc` is, and the environment it runs in. */
export interface HcSettings {
  /** hc's full path: HERDR_HC, or ~/.local/bin/hc, since apps launchd starts have no ~/.local/bin on PATH. */
  path: string;
  /** The host's environment. Variables starting HC_ are left out, so hc does not sign what it types as the terminal the host runs in. */
  environment: Record<string, string | undefined>;
}

const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

/** herdr-core's `hc`, run as a process with Python's timeouts and error words. */
export class ProcessHc implements Hc {
  private readonly environment: Record<string, string | undefined>;

  /** @param settings hc's path and the environment to run it in */
  constructor(private readonly settings: HcSettings) {
    this.environment = Processes.without(settings.environment, "HC_");
  }

  /** Whether hc is there. */
  installed(): boolean {
    return existsSync(this.settings.path);
  }

  /** What hc printed; its own message when it fails. */
  async text(args: readonly string[], timeoutSeconds: number): Promise<string> {
    const done = await this.run(args, timeoutSeconds);
    if (done.timedOut)
      throw new HerdrTimeout(
        `hc ${args[0]} took longer than ${timeoutSeconds} seconds`,
      );
    if (done.exitCode !== 0) {
      const out = decode(done.stdout) || decode(done.stderr);
      throw new HerdrError(
        HerdrOutput.errorText(out) || `hc ${args[0]} failed`,
      );
    }
    return decode(done.stdout);
  }

  /** hc's output as bytes; nothing when it fails. */
  async bytes(
    args: readonly string[],
    timeoutSeconds: number,
  ): Promise<Uint8Array> {
    const done = await this.run(args, timeoutSeconds);
    if (done.timedOut)
      throw new HerdrError(
        `hc ${args[0]} took longer than ${timeoutSeconds} seconds`,
      );
    return done.exitCode === 0 ? done.stdout : new Uint8Array();
  }

  /** hc with bytes on its standard input. */
  async withInput(
    args: readonly string[],
    data: Uint8Array,
    timeoutSeconds: number,
  ): Promise<HcRun> {
    const done = await this.run(args, timeoutSeconds, data);
    if (done.timedOut)
      throw new HerdrTimeout(
        `hc ${args[0]} took longer than ${timeoutSeconds} seconds`,
      );
    return { exitCode: done.exitCode, stdout: done.stdout };
  }

  /** Reads hc's output line by line until it stops. */
  async follow(
    args: readonly string[],
    line: (text: string) => void,
  ): Promise<void> {
    let child: ReturnType<typeof Bun.spawn> | null = null;
    try {
      child = Bun.spawn([this.settings.path, ...args], {
        stdin: "ignore",
        stdout: "pipe",
        stderr: "ignore",
        env: this.environment,
      });
    } catch {
      // hc could not start, as Python's Popen raised OSError: the follower tries again later.
      child = null;
    }
    if (!child) return;
    const decoder = new TextDecoder();
    let rest = "";
    for await (const chunk of child.stdout as ReadableStream<Uint8Array>) {
      const lines = (rest + decoder.decode(chunk, { stream: true })).split(
        "\n",
      );
      rest = lines.pop() ?? "";
      for (const text of lines) line(`${text}\n`);
    }
    if (rest) line(rest);
    await child.exited;
  }

  private async run(
    args: readonly string[],
    timeoutSeconds: number,
    input?: Uint8Array,
  ) {
    if (!this.installed())
      throw new HerdrError(
        `Herdr isn't installed on this computer (no hc at ${this.settings.path})`,
      );
    return Processes.run([this.settings.path, ...args], {
      timeoutSeconds,
      environment: this.environment,
      ...(input ? { input } : {}),
    });
  }
}
