/** What a finished process left: its exit code and output, and whether it ran out of time. */
export interface Finished {
  exitCode: number;
  stdout: Uint8Array;
  stderr: Uint8Array;
  /** It ran past its time and was stopped, as Python's subprocess.run raised TimeoutExpired. */
  timedOut: boolean;
}

/** How to run one command. */
export interface RunOptions {
  /** Seconds before it is stopped. */
  timeoutSeconds: number;
  /** The environment it gets. */
  environment?: Record<string, string | undefined>;
  /** Bytes for its standard input. */
  input?: Uint8Array;
  /** The folder it runs in. */
  folder?: string;
}

/** Commands run to the end, as Python's subprocess.run ran them. */
export class Processes {
  /** Runs a command and collects its output; a command that cannot start rejects. */
  static async run(
    command: readonly string[],
    options: RunOptions,
  ): Promise<Finished> {
    const child = Bun.spawn([...command], {
      stdin: options.input ?? "ignore",
      stdout: "pipe",
      stderr: "pipe",
      ...(options.environment ? { env: options.environment } : {}),
      ...(options.folder ? { cwd: options.folder } : {}),
    });
    const collected = Promise.all([
      Processes.bytes(child.stdout),
      Processes.bytes(child.stderr),
      child.exited,
    ]);
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Past the time the process is killed and its pipes are left: a child it started may hold them open.
    const late = new Promise<"late">((resolve) => {
      timer = setTimeout(() => resolve("late"), options.timeoutSeconds * 1000);
    });
    try {
      const done = await Promise.race([collected, late]);
      if (done === "late") {
        child.kill("SIGKILL");
        // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: the command already ran out of time and the answer says so; its pipes may never close
        collected.catch(() => undefined);
        const empty = new Uint8Array();
        return { exitCode: -9, stdout: empty, stderr: empty, timedOut: true };
      }
      const [stdout, stderr, exitCode] = done;
      return { exitCode, stdout, stderr, timedOut: false };
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * A pipe's bytes as a Uint8Array. Bun 1.3's `Response.bytes()` sometimes
   * gives an ArrayBuffer instead: seen under herdr_agents, where several hc
   * reads run at once, and the reads after it failed on `indexOf`.
   */
  static async bytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  /** The environment without the variables a name starts with. */
  static without(
    environment: Record<string, string | undefined>,
    prefix: string,
  ): Record<string, string | undefined> {
    return Object.fromEntries(
      Object.entries(environment).filter(([name]) => !name.startsWith(prefix)),
    );
  }
}
