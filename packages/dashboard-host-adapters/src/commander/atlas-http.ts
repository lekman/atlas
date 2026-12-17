import {
  type AtlasServer,
  PythonJson,
  PythonValues,
} from "@atlas/dashboard-host";
import type { AtlasCurl } from "./atlas-curl";
import { JsonRequests, NoAnswer, type Reply } from "./json-requests";
import { SettingsFiles } from "./settings-files";

const NO_ANSWER =
  "Atlas didn't answer; is the Mac mini awake and on the tailnet?";
const ACCEPT = { Accept: "application/json" };

/**
 * The Atlas server at atlas.json's https url. Tailscale Serve names the
 * caller, so no token is sent.
 */
export class AtlasHttp implements AtlasServer {
  /**
   * @param settingsPath atlas.json in the configuration folder
   * @param curl reads within a deadline for the whole request
   * @param address the server's address from the environment, used instead of atlas.json
   */
  constructor(
    private readonly settingsPath: string,
    private readonly curl: AtlasCurl,
    private readonly address?: string,
  ) {}

  /** The server's url; atlas.json's absence in the words given. */
  async url(
    missing = "atlas.json isn't in the configuration folder yet",
  ): Promise<string> {
    if (this.address) return new URL(this.address).origin;
    const { url } = await SettingsFiles.address(this.settingsPath, missing);
    if (!url.startsWith("https://"))
      throw new Error("atlas.json needs an https url");
    return url;
  }

  /** GET with Atlas's JSON answer, the headers in lower case when asked for. */
  async get(
    path: string,
    headers?: Record<string, string>,
    timeoutSeconds = 10,
  ): Promise<unknown> {
    return this.read((await this.url()) + path, timeoutSeconds, headers);
  }

  /** GET within `seconds` for the whole request, through curl. */
  async getWithin(path: string, seconds: number): Promise<unknown> {
    return this.curl.get((await this.url()) + path, seconds);
  }

  /** GET /api/hosts/network. */
  async network(): Promise<unknown> {
    const url = await this.url("atlas.json isn't in _Dashboard Sync yet");
    return this.read(`${url}/api/hosts/network`, 10);
  }

  /** GET /api/questions?state=open, with urllib's own error words. */
  async openQuestions(): Promise<unknown> {
    const url = `${await this.url()}/api/questions?state=open`;
    let reply: Reply;
    try {
      reply = await JsonRequests.send(
        url,
        { method: "GET", headers: ACCEPT },
        10,
      );
    } catch (error) {
      if (!(error instanceof NoAnswer)) throw error;
      throw new Error(`<urlopen error ${error.message}>`, { cause: error });
    }
    if (JsonRequests.refused(reply))
      throw new Error(`HTTP Error ${reply.status}: ${reply.statusText}`);
    return JsonRequests.jsonOr(reply.body, []);
  }

  /** POST of an answer or a withdrawal. */
  async postAnswer(path: string, body: unknown): Promise<void> {
    const init = {
      method: "POST",
      headers: { "Content-Type": "application/json", ...ACCEPT },
      body: PythonJson.dumps(body),
    };
    let reply: Reply;
    try {
      reply = await JsonRequests.send((await this.url()) + path, init, 10);
    } catch (error) {
      if (!(error instanceof NoAnswer)) throw error;
      throw new Error(NO_ANSWER, { cause: error });
    }
    if (JsonRequests.refused(reply)) {
      const detail = AtlasHttp.detail(reply.body);
      throw new Error(
        `Atlas refused the answer (${reply.status})${detail ? `: ${detail}` : ""}`,
      );
    }
    JsonRequests.jsonOr(reply.body, {});
  }

  /** The refusal's `error`, or "" when its body is not JSON. */
  private static detail(body: Uint8Array): string {
    let refusal: unknown = {};
    try {
      refusal = JsonRequests.jsonOr(body, {});
    } catch {
      // a refusal that is not JSON has no detail
    }
    return PythonValues.text(PythonValues.get(refusal, "error"));
  }

  private async read(
    url: string,
    timeoutSeconds: number,
    headers?: Record<string, string>,
  ): Promise<unknown> {
    let reply: Reply;
    try {
      reply = await JsonRequests.send(
        url,
        { method: "GET", headers: ACCEPT },
        timeoutSeconds,
      );
    } catch (error) {
      if (!(error instanceof NoAnswer)) throw error;
      throw new Error(NO_ANSWER, { cause: error });
    }
    if (JsonRequests.refused(reply))
      throw new Error(`Atlas answered HTTP ${reply.status}`);
    if (headers) Object.assign(headers, reply.headers);
    try {
      return JsonRequests.jsonOr(reply.body, {});
    } catch (error) {
      throw new Error("Atlas's answer wasn't JSON", { cause: error });
    }
  }
}
