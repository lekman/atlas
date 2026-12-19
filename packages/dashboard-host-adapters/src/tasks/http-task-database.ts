// biome-ignore-all lint/plugin/@lekman/biome-config/no-requests: baseline in architecture.json
import {
  type TaskDatabase,
  type TasksConfiguration,
  TasksError,
  TasksProtocol,
} from "@atlas/dashboard-host";
import { Keychain } from "./keychain";

const TIMEOUT_MILLISECONDS = 15_000;
const NO_ANSWER =
  "the tasks server didn't answer; is the Mac mini awake and on the tailnet?";

/** The task database through its MCP server over HTTP, with the token from the Keychain. */
export class HttpTaskDatabase implements TaskDatabase {
  /**
   * @param configurationFile tasks.json in the configuration folder
   * @param keychain where the token is read from
   */
  constructor(
    private readonly configurationFile: string,
    private readonly keychain: Keychain = new Keychain(),
  ) {}

  /** tasks.json, or null when there is none. */
  async configuration(): Promise<TasksConfiguration | null> {
    const file = Bun.file(this.configurationFile);
    if (!(await file.exists())) return null;
    return TasksProtocol.configuration(JSON.parse(await file.text()));
  }

  /** One tools/call; the tool's JSON answer, or its text. */
  async call(
    configuration: TasksConfiguration,
    tool: string,
    args: Record<string, unknown>,
  ): Promise<unknown> {
    const url = String(configuration.url);
    const body = TasksProtocol.request(tool, args);
    const token = await this.keychain.token(
      TasksProtocol.service(configuration),
    );
    let raw: Uint8Array;
    try {
      const response = await fetch(url, {
        method: "POST",
        body,
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json, text/event-stream",
        },
        signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
      });
      if (response.status < 200 || response.status >= 300)
        throw TasksProtocol.refused(response.status);
      raw = await response.bytes();
    } catch (error) {
      if (error instanceof TasksError) throw error;
      // The cause can quote the request, so it is left out, as the Python's `from None` left it out.
      // biome-ignore lint/style/useErrorCause: the cause may quote the request; the page's words are enough
      throw new TasksError(NO_ANSWER);
    }
    return TasksProtocol.answer(
      new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw),
      tool,
    );
  }
}
