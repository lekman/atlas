import { PythonJson } from "../core/python-json";
import { PythonText } from "../core/python-text";
import { PythonData } from "./python-data";

/** sync_jira.py's shaping: one Jira issue as the Dashboard keeps it, and the line the script prints. */
export class JiraIssues {
  /** The issues assigned to you that are not done, last updated first. */
  static readonly query =
    "assignee = currentUser() AND statusCategory != Done ORDER BY updated DESC";
  /** The only fields read. */
  static readonly fields =
    "summary,status,priority,issuetype,duedate,updated,parent";

  /** Key, summary, status, priority, type, parent, due date and updated time; nothing else leaves the machine. */
  static item(issue: unknown, site: string): Record<string, unknown> {
    const fields = PythonData.get(issue, "fields", {});
    const status = PythonData.or(PythonData.get(fields, "status"), {});
    const name = (value: unknown, key = "name") =>
      PythonData.get(PythonData.or(value, {}), key);
    const key = PythonData.item(issue, "key");
    return {
      key,
      url: `${site}/browse/${PythonData.str(key)}`,
      summary: JiraIssues.cut(
        PythonData.or(PythonData.get(fields, "summary"), ""),
      ),
      status: PythonData.get(status, "name"),
      category: name(PythonData.get(status, "statusCategory"), "key"),
      priority: name(PythonData.get(fields, "priority")),
      type: name(PythonData.get(fields, "issuetype")),
      parent: name(PythonData.get(fields, "parent"), "key"),
      due: PythonData.get(fields, "duedate"),
      updated: PythonData.get(fields, "updated"),
    };
  }

  /** The line the script prints: `{"ok": …, "issues": n, "error": …}`. */
  static summary(out: Record<string, unknown>): string {
    const items = Array.isArray(out.items) ? out.items : [];
    return PythonJson.dumps({
      ok: out.ok,
      issues: items.length,
      error: out.error ?? null,
    });
  }

  /** `value[:200]`. */
  private static cut(value: unknown): unknown {
    if (typeof value === "string") return PythonText.cut(value, 200);
    if (Array.isArray(value)) return value.slice(0, 200);
    throw PythonData.error(
      "TypeError",
      `'${PythonData.typeName(value)}' object is not subscriptable`,
    );
  }
}
