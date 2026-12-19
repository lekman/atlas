// biome-ignore-all lint/plugin/@lekman/biome-config/no-requests: baseline in architecture.json
import type { JiraPage } from "@atlas/dashboard-host";

/** Jira's pages fetched over HTTPS, with failures named as Python's urllib named them. */
export class JiraPages {
  /** One GET. No answer rejects as URLError, an answer that stops coming as timeout. */
  static async fetch(
    url: string,
    headers: Record<string, string>,
    timeoutSeconds: number,
  ): Promise<JiraPage> {
    const signal = AbortSignal.timeout(timeoutSeconds * 1000);
    let response: Response;
    try {
      response = await fetch(url, { headers, signal });
    } catch (error) {
      throw JiraPages.named("URLError", error);
    }
    try {
      return { status: response.status, body: await response.text() };
    } catch (error) {
      throw JiraPages.named(signal.aborted ? "timeout" : "URLError", error);
    }
  }

  private static named(name: string, cause: unknown): Error {
    const error = new Error(name, { cause });
    error.name = name;
    return error;
  }
}
