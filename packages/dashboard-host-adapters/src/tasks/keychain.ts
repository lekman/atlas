import { PythonText, TasksError } from "@atlas/dashboard-host";
import { Processes } from "../core/processes";

/** The macOS Keychain's `security` command. */
const SECURITY = "/usr/bin/security";

/** The tasks token, read from the Keychain on each call. It is never logged or returned in an error. */
export class Keychain {
  /** @param command the `security` command; a spec gives a stand-in */
  constructor(private readonly command: string = SECURITY) {}

  /** The token stored under the service, within 10 seconds. */
  async token(service: string): Promise<string> {
    let finished: Awaited<ReturnType<typeof Processes.run>>;
    try {
      finished = await Processes.run(
        [this.command, "find-generic-password", "-s", service, "-w"],
        { timeoutSeconds: 10 },
      );
    } catch (error) {
      throw new TasksError("couldn't read the tasks token from the Keychain", {
        cause: error,
      });
    }
    if (finished.timedOut)
      throw new TasksError("couldn't read the tasks token from the Keychain");
    const token = PythonText.strip(new TextDecoder().decode(finished.stdout));
    if (finished.exitCode !== 0 || !token)
      throw new TasksError(`no tasks token in the Keychain under ${service}`);
    return token;
  }
}
