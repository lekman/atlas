import { z } from "zod/v4";

/** `security -i` cuts a line at 4096 bytes and still reports success, so a longer value is refused. */
const MAXIMUM = 3800;

/** The exit code of `security` for an item that does not exist. */
const NOT_FOUND = 44;

const Stored = z.record(z.string(), z.string());

/** Runs `security` with these arguments and this input. */
export type Security = (
  args: string[],
  input?: string,
) => Promise<{ exitCode: number; output: string }>;

/**
 * Credentials in the macOS Keychain: one item for each connector, holding
 * base64 of a JSON object of text values. A value is written on standard
 * input, because a command's arguments show in the process list.
 */
export class Keychain {
  constructor(
    private readonly security: Security = (args, input) =>
      Keychain.run(args, input),
  ) {}

  /** The name of a connector's Keychain item. */
  static item(connector: string): string {
    if (!/^[a-z0-9-]+$/.test(connector))
      throw new Error("a connector's id is lower-case letters, digits and -");
    return `atlas-connector-${connector}`;
  }

  /** A connector's credential, or undefined when it has none. A locked Keychain throws. */
  async read(connector: string): Promise<Record<string, string> | undefined> {
    const { exitCode, output } = await this.security([
      "find-generic-password",
      "-s",
      Keychain.item(connector),
      "-w",
    ]);
    if (exitCode === NOT_FOUND) return undefined;
    if (exitCode !== 0) throw new Error("the Keychain could not be read");
    const stored = Stored.safeParse(
      Keychain.json(Buffer.from(output.trim(), "base64").toString("utf8")),
    );
    if (!stored.success)
      throw new Error("the Keychain item is not one Atlas wrote");
    return stored.data;
  }

  /** Saves a credential over any older one, and reads it back to be sure. */
  async write(
    connector: string,
    credential: Record<string, string>,
  ): Promise<void> {
    const value = Buffer.from(JSON.stringify(credential)).toString("base64");
    if (value.length > MAXIMUM)
      throw new Error("the credential is too long for the Keychain");
    const { exitCode } = await this.security(
      ["-i"],
      `add-generic-password -U -a atlas -s ${Keychain.item(connector)} -w ${value}\n`,
    );
    const saved = exitCode === 0 ? await this.read(connector) : undefined;
    if (JSON.stringify(saved) !== JSON.stringify(credential))
      throw new Error("the Keychain did not keep the credential");
  }

  /** Deletes a connector's credential, if it has one. */
  async remove(connector: string): Promise<void> {
    const { exitCode } = await this.security([
      "delete-generic-password",
      "-s",
      Keychain.item(connector),
    ]);
    if (exitCode !== 0 && exitCode !== NOT_FOUND)
      throw new Error("the Keychain did not delete the credential");
  }

  /** The JSON in a text, or undefined. The parser's own error is dropped, because it can quote the text. */
  private static json(text: string): unknown {
    try {
      return JSON.parse(text);
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: read() turns undefined into its own error, and this one can quote a secret
    } catch {
      return undefined;
    }
  }

  /**
   * Runs macOS's `security`, or another `program` in the specs, which also
   * run on Linux. Its error text is dropped, since it can repeat the input.
   */
  static async run(
    args: string[],
    input?: string,
    program = "/usr/bin/security",
  ) {
    const child = Bun.spawn([program, ...args], {
      stdin: input === undefined ? "ignore" : new TextEncoder().encode(input),
      stdout: "pipe",
      stderr: "ignore",
      timeout: 10_000,
    });
    const output = await new Response(child.stdout).text();
    return { exitCode: await child.exited, output };
  }
}
