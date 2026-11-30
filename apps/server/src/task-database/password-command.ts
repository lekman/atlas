/** Why the password command gave no password. Holds no output. */
export class PasswordCommandFailed extends Error {
  readonly code = "PASSWORD_COMMAND_FAILED";
  constructor(exitCode: number | null) {
    super(`the password command exited with ${exitCode}`);
    this.name = "PasswordCommandFailed";
  }
}

/** The task database's password, from a command such as the macOS Keychain's. */
export class PasswordCommand {
  /**
   * Splits a command into its arguments without a shell: on spaces, with
   * single or double quotes holding an argument together. Nothing is
   * expanded, so the value cannot run anything but the one program it names.
   */
  static split(command: string): string[] {
    const parts: string[] = [];
    const pattern = /"([^"]*)"|'([^']*)'|(\S+)/g;
    for (const match of command.matchAll(pattern))
      parts.push(match[1] ?? match[2] ?? match[3] ?? "");
    return parts;
  }

  /**
   * The password from a command, such as `security find-generic-password -s
   * <service> -w`. The command runs once; if it fails, it runs again on the
   * next read, so a Keychain that was locked at start is picked up later.
   * Its output is trimmed and never logged.
   */
  static reader(command: string): () => Promise<string> {
    const argumentsList = PasswordCommand.split(command);
    let password: string | undefined;
    return async () => {
      if (password !== undefined) return password;
      const child = Bun.spawn(argumentsList, {
        stdin: "ignore",
        stdout: "pipe",
        stderr: "ignore",
      });
      const [output, exitCode] = await Promise.all([
        new Response(child.stdout).text(),
        child.exited,
      ]);
      if (exitCode !== 0) throw new PasswordCommandFailed(exitCode);
      password = output.trim();
      return password;
    };
  }
}

/** A command split into its arguments; see `PasswordCommand.split`. */
export const splitCommand = (command: string): string[] =>
  PasswordCommand.split(command);

/** The password from a command; see `PasswordCommand.reader`. */
export const passwordFromCommand = (command: string): (() => Promise<string>) =>
  PasswordCommand.reader(command);
