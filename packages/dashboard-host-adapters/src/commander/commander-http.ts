import { type CommanderClient, PythonJson } from "@atlas/dashboard-host";
import { JsonRequests, NoAnswer } from "./json-requests";
import { SettingsFiles } from "./settings-files";

const TIMEOUT_SECONDS = 10;

/**
 * Commander on the Mac mini, at commander.json's url with its token. The
 * page never sees either, and no error ever echoes the request, since it
 * carries the token.
 */
export class CommanderHttp implements CommanderClient {
  /** @param settingsPath commander.json in the configuration folder */
  constructor(private readonly settingsPath: string) {}

  /** One request: Commander's JSON answer, or null for an empty one. */
  async request(
    method: "GET" | "POST",
    path: string,
    body?: unknown,
  ): Promise<unknown> {
    const { url, token } = await SettingsFiles.address(
      this.settingsPath,
      "commander.json isn't in _Dashboard Sync yet",
    );
    if (!(url.startsWith("http://") || url.startsWith("https://")) || !token)
      throw new Error("commander.json needs a url and a token");
    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    };
    const init = {
      method,
      headers,
      ...(body !== undefined && body !== null
        ? { body: PythonJson.dumps(body) }
        : {}),
    };
    let reply: Awaited<ReturnType<typeof JsonRequests.send>>;
    try {
      reply = await JsonRequests.send(url + path, init, TIMEOUT_SECONDS);
    } catch (error) {
      if (!(error instanceof NoAnswer)) throw error;
      throw new Error(
        "Commander didn't answer; is the Mac mini awake and on the tailnet?",
        {
          cause: error,
        },
      );
    }
    if (JsonRequests.refused(reply))
      throw new Error(`Commander answered HTTP ${reply.status}`);
    if (JsonRequests.blank(reply.body)) return null;
    try {
      return JsonRequests.json(reply.body);
    } catch (error) {
      throw new Error("Commander's answer wasn't JSON", { cause: error });
    }
  }
}
