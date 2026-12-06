/**
 * The tool route: `POST /api/host/dashboard/:tool` calls one allowed tool
 * on the dashboard MCP server with the body as its arguments.
 */
import { isDashboardTool, type DashboardHost } from "./dashboard-host";
import { json, readJson, refusal } from "./sidebar-request";

/** The most a tool's arguments may weigh. They are a few ids and a date. */
const maximumArgumentBytes = 64 * 1024;

/**
 * The most `herdr_upload`'s arguments may weigh: files of up to 25 MB in
 * all (`TOTAL_MAX` in `apps/dashboard-host/herdr_upload.py`), as base64,
 * which takes 4 bytes for every 3, with room for the names and the JSON.
 */
const maximumUploadBytes = 36 * 1024 * 1024;

/** The tools whose arguments may weigh more than `maximumArgumentBytes`. */
const argumentLimits: Partial<Record<string, number>> = {
  herdr_upload: maximumUploadBytes,
};

/** The most the named tool's arguments may weigh, in bytes. */
export function argumentLimit(name: string): number {
  return argumentLimits[name] ?? maximumArgumentBytes;
}

/** Calls the named tool with the request's body, or answers why it cannot. */
export async function callTool(
  request: Request,
  name: string,
  dashboard: DashboardHost | undefined,
): Promise<Response> {
  if (request.method !== "POST")
    return refusal(405, "tool_error", "call a tool with POST");
  if (!isDashboardTool(name))
    return refusal(
      404,
      "not_in_manifest",
      "the sidebar does not use that tool",
    );
  if (!dashboard)
    return refusal(
      503,
      "server_not_connected",
      "the dashboard server is not set up on this Atlas server",
    );
  const read = await readJson(request, argumentLimit(name));
  if ("refused" in read) return read.refused;
  const args = read.body ?? {};
  if (typeof args !== "object" || Array.isArray(args))
    return refusal(400, "tool_error", "the arguments must be an object");
  const answer = await dashboard.call(name, args as Record<string, unknown>);
  if (answer.ok) return json(answer.result);
  return refusal(
    answer.code === "tool_error" ? 502 : 503,
    answer.code,
    answer.message,
  );
}
