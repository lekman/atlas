import { PythonJson } from "../core/python-json";
import { PythonText } from "../core/python-text";
import type { TasksConfiguration } from "../core/types";
import { TasksError } from "./errors";
import { PythonData } from "./python-data";

/** The task database's MCP exchange as tasks_source.py spoke it: tasks.json, the request and the answer. */
export class TasksProtocol {
  /** tasks.json checked: it needs an http(s) url and at least one client. */
  static configuration(raw: unknown): TasksConfiguration {
    const url = PythonData.str(PythonData.or(PythonData.get(raw, "url"), ""));
    if (
      !(url.startsWith("http://") || url.startsWith("https://")) ||
      !PythonData.truthy(PythonData.get(raw, "clients"))
    )
      throw new TasksError("tasks.json needs a url and at least one client");
    return raw as TasksConfiguration;
  }

  /** The Keychain service that holds the token: keychainService, or "tasks-mcp-token". */
  static service(configuration: TasksConfiguration): string {
    return PythonData.str(
      PythonData.or(configuration.keychainService ?? null, "tasks-mcp-token"),
    );
  }

  /** The tools/call request's body, written as Python's json.dumps wrote it. */
  static request(tool: string, args: Record<string, unknown>): string {
    return PythonJson.dumps({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: tool, arguments: args },
    });
  }

  /** The words for an HTTP status the server refused with. */
  static refused(status: number): TasksError {
    return new TasksError(
      status === 401
        ? "the tasks server refused the token (401)"
        : `the tasks server answered HTTP ${status}`,
    );
  }

  /**
   * The tool's JSON answer, or its text when that is not JSON. A
   * server-sent events answer is read from its last `data:` line.
   */
  static answer(raw: string, tool: string): unknown {
    const lines = PythonText.splitLines(raw)
      .filter((line) => line.startsWith("data:"))
      .map((line) => PythonText.strip(line.slice(5)));
    let message: unknown;
    try {
      message = JSON.parse(lines.length > 0 ? (lines.at(-1) as string) : raw);
    } catch (error) {
      throw new TasksError("the tasks server's answer wasn't JSON", {
        cause: error,
      });
    }
    if (TasksProtocol.has(message, "error")) {
      const error = PythonData.or(PythonData.item(message, "error"), {});
      const words = PythonData.or(
        PythonData.get(error, "message"),
        "the tasks server returned an error",
      );
      throw new TasksError(PythonText.cut(PythonData.str(words), 200));
    }
    const result = PythonData.or(PythonData.get(message, "result"), {});
    const content = PythonData.or(PythonData.get(result, "content"), [{}]);
    const first = Array.isArray(content)
      ? content[0]
      : PythonData.item(content, "0");
    const text = PythonData.or(
      PythonData.get(PythonData.or(first, {}), "text"),
      "",
    );
    if (PythonData.truthy(PythonData.get(result, "isError")))
      throw new TasksError(
        PythonData.str(
          PythonData.or(TasksProtocol.cut(text, 300), `${tool} was refused`),
        ),
      );
    if (typeof text !== "string")
      throw PythonData.error(
        "TypeError",
        `the JSON object must be str, bytes or bytearray, not ${PythonData.typeName(text)}`,
      );
    try {
      return JSON.parse(text);
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
    return text;
  }

  /** `"error" in message`: a dict's key, a list's item or a string's part. */
  private static has(message: unknown, key: string): boolean {
    if (typeof message === "string") return message.includes(key);
    if (Array.isArray(message)) return message.includes(key);
    return PythonData.isDict(message) && Object.hasOwn(message, key);
  }

  private static cut(text: unknown, count: number): unknown {
    return typeof text === "string" ? PythonText.cut(text, count) : text;
  }
}
