// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * The documents the sidebar stores in SQLite, each with a version that
 * only rises. A write or a deletion tells every open page the new version.
 *
 * A document's path is in the query, not the route, so the request log,
 * which holds the path only, never names a page or a task.
 */
import { eq, sql } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import { sidebarDocuments } from "./schema";
import { json, readJson, refusal } from "./sidebar-request";

/** The paths the sidebar stores: `board/<name>`, `details/<key>` and `prs/<key>`. */
const documentPath = /^(board|details|prs)\/[a-z0-9_.-]{1,180}$/;

/** The most a stored document may weigh. A worklist or details page fits well under it. */
const maximumDocumentBytes = 2 * 1024 * 1024;

/** The document route: GET, PUT and DELETE on `/api/sidebar/doc?path=`. */
export function documentRoute(
  database: AtlasDatabase,
  broadcast: (frame: string) => void,
): (request: Request, url: URL) => Promise<Response> {
  function read(path: string) {
    const row = database
      .select()
      .from(sidebarDocuments)
      .where(eq(sidebarDocuments.path, path))
      .get();
    return {
      path,
      exists: row?.data !== null && row?.data !== undefined,
      data:
        row?.data !== null && row?.data !== undefined
          ? (JSON.parse(row.data) as unknown)
          : null,
      version: row?.version ?? 0,
    };
  }

  /** Writes a document, or its deletion with null, and tells open pages its version. */
  function store(path: string, data: unknown): number {
    const text =
      data === null || data === undefined ? null : JSON.stringify(data);
    const updatedAt = new Date().toISOString();
    const version = database
      .insert(sidebarDocuments)
      .values({ path, data: text, version: 1, updatedAt })
      .onConflictDoUpdate({
        target: sidebarDocuments.path,
        set: {
          data: text,
          updatedAt,
          version: sql`${sidebarDocuments.version} + 1`,
        },
      })
      .returning({ version: sidebarDocuments.version })
      .get()?.version;
    if (version === undefined) throw new Error("the document was not stored");
    broadcast(
      `event: sidebar-doc\ndata: ${JSON.stringify({ path, version })}\n\n`,
    );
    return version;
  }

  return async (request, url) => {
    const path = url.searchParams.get("path") ?? "";
    if (!documentPath.test(path))
      return refusal(
        400,
        "tool_error",
        "the document path is not one the sidebar stores",
      );
    switch (request.method) {
      case "GET":
        return json(read(path));
      case "PUT": {
        const sent = await readJson(request, maximumDocumentBytes);
        if ("refused" in sent) return sent.refused;
        return json({ path, version: store(path, sent.body) });
      }
      case "DELETE":
        return json({ path, version: store(path, null) });
      default:
        return refusal(405, "tool_error", "use GET, PUT or DELETE");
    }
  };
}
