/**
 * The event routes: list the log after a sequence, post one event, and
 * read one item's log from the task database.
 */
import { ZodError } from "zod/v4";

import { Identifier, type AtlasEvent, type ItemLog } from "@atlas/core";

import { json, maximumBodyBytes, problem } from "./api-reply";
import type { AtlasDatabase } from "./database";
import { EventRejected, listEvents, type StoredEvent } from "./store";
import type { TaskCache } from "./task-cache";

/** The item log route: `/api/items/<id>/log`. */
export const itemLogPath = /^\/api\/items\/([^/]+)\/log$/;

/** `GET /api/events`: the log after `?after=<sequence>`, oldest first. */
export function eventsAfter(database: AtlasDatabase, url: URL): Response {
  const after = url.searchParams.get("after") ?? "0";
  if (!/^\d+$/.test(after))
    return problem(400, "after must be a sequence number");
  return json(listEvents(database, Number(after)));
}

/** `POST /api/events`: stores one event through `record`, or says why not. */
export async function postEvent(
  request: Request,
  record: (event: AtlasEvent) => StoredEvent,
): Promise<Response> {
  // A JSON content type makes a cross-site form or script send a preflight,
  // which this server never answers, so another site cannot post here
  // through a browser on the tailnet.
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json"))
    return problem(415, "send the event as application/json");
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > maximumBodyBytes) return problem(413, "the event is too large");
  const text = await request.text();
  if (new TextEncoder().encode(text).length > maximumBodyBytes)
    return problem(413, "the event is too large");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return problem(400, "the body is not JSON");
  }
  try {
    return json(record(body as AtlasEvent), 201);
  } catch (error) {
    if (error instanceof ZodError)
      return problem(400, "the event does not match the model", error.issues);
    if (error instanceof EventRejected)
      return problem(error.reason === "missing" ? 404 : 409, error.message);
    throw error;
  }
}

/**
 * One item's log. Empty without a task source, and for an item the task
 * source does not hold. The log line names the failure only.
 */
export async function itemLog(
  rawId: string,
  tasks?: TaskCache,
): Promise<Response> {
  let id: string;
  try {
    id = decodeURIComponent(rawId);
  } catch {
    return problem(400, "the item id is not a valid identifier");
  }
  if (!Identifier.safeParse(id).success)
    return problem(400, "the item id is not a valid identifier");
  if (!tasks) return json({ entries: [] } satisfies ItemLog);
  try {
    return json({ entries: await tasks.readItemLog(id) } satisfies ItemLog);
  } catch {
    return problem(503, "the task database did not answer");
  }
}
