import { PythonText } from "../core/python-text";
import { Times } from "../core/times";
import { JiraIssues } from "./jira-issues";
import { PythonData } from "./python-data";
import { PythonUrl } from "./python-url";
import type { JiraFetch } from "./types";

const PAGES = 5; // at most 500 issues
const TIMEOUT_SECONDS = 60;

/**
 * sync_jira.py: reads the Jira issues assigned to you (not done) for the
 * Dashboard. Credentials come from jira.json and never leave the machine.
 */
export class JiraSync {
  /**
   * The document the script writes. A failed read keeps `ok: false` and
   * names the failure: `http_<status>`, or the kind of error as Python named
   * it. A jira.json without a site throws, as the Python script stopped.
   */
  static async read(
    configuration: unknown,
    fetchPage: JiraFetch,
    now: Date,
  ): Promise<Record<string, unknown>> {
    const out: Record<string, unknown> = {
      syncedAt: Times.isoSeconds(now),
      ok: false,
      items: [],
    };
    const email = PythonData.get(configuration, "email");
    const token = PythonData.get(configuration, "token");
    if (!PythonData.truthy(email) || !PythonData.truthy(token)) {
      out.error = "not_configured";
      return out;
    }
    const site = PythonData.item(configuration, "site");
    if (typeof site !== "string")
      throw PythonData.error(
        "AttributeError",
        `'${PythonData.typeName(site)}' object has no attribute 'rstrip'`,
      );
    const base = PythonText.stripOf(site, "/", "end");
    const bytes = new TextEncoder().encode(
      `${PythonData.str(email)}:${PythonData.str(token)}`,
    );
    const auth = btoa(
      Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""),
    );
    try {
      out.items = await JiraSync.pages(base, auth, fetchPage);
      out.ok = true;
    } catch (error) {
      const status = (error as { status?: unknown }).status;
      out.error =
        typeof status === "number"
          ? `http_${status}`
          : error instanceof Error
            ? error.name
            : "Exception";
    }
    return out;
  }

  /** Every page of issues, following nextPageToken. */
  private static async pages(
    site: string,
    auth: string,
    fetchPage: JiraFetch,
  ): Promise<unknown[]> {
    const items: unknown[] = [];
    let next: unknown = null;
    for (let page = 0; page < PAGES; page++) {
      const query: Record<string, string> = {
        jql: JiraIssues.query,
        fields: JiraIssues.fields,
        maxResults: "100",
      };
      if (PythonData.truthy(next)) query.nextPageToken = PythonData.str(next);
      const answer = await fetchPage(
        `${site}/rest/api/3/search/jql?${PythonUrl.encode(query)}`,
        { Authorization: `Basic ${auth}`, Accept: "application/json" },
        TIMEOUT_SECONDS,
      );
      if (answer.status < 200 || answer.status >= 300)
        throw Object.assign(
          PythonData.error("HTTPError", `HTTP Error ${answer.status}`),
          { status: answer.status },
        );
      const body = JiraSync.json(answer.body);
      for (const issue of PythonData.iterate(
        PythonData.get(body, "issues", []),
      ))
        items.push(JiraIssues.item(issue, site));
      next = PythonData.get(body, "nextPageToken");
      if (
        !PythonData.truthy(next) ||
        PythonData.truthy(PythonData.get(body, "isLast"))
      )
        break;
    }
    return items;
  }

  private static json(text: string): unknown {
    try {
      return JSON.parse(PythonText.stripStart(text));
    } catch (error) {
      throw Object.assign(
        PythonData.error("JSONDecodeError", "Expecting value"),
        { cause: error },
      );
    }
  }
}
