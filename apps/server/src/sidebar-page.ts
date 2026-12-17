/**
 * The built sidebar and console pages, marked as served by Atlas so the
 * runtime inside them calls this server's routes.
 *
 * The page may be shown in a frame inside another app, so it is served
 * without `X-Frame-Options` or a `frame-ancestors` rule. Its requests are
 * same-origin with the frame (the runtime uses the frame's own
 * `location.origin`), so they work framed as they do on their own.
 */
import { closeSync, fstatSync, openSync, readFileSync } from "node:fs";

import { OfflineScript } from "./offline/offline-script";
import { refusal } from "./sidebar-request";

/**
 * The tag the server runtime looks for; see `SERVER_MARKER` in the runtime.
 * It names the connectors this server answers for, so the page shows their
 * panels. The names are the server's own constants.
 */
function marker(connectors: string[]): string {
  const names = connectors.length
    ? ` data-connectors="${connectors.join(",")}"`
    : "";
  return `<meta name="atlas-runtime" content="server"${names} />`;
}

/** Adds the server marker to the page's head, and the script that keeps offline copies. */
export function markPage(html: string, connectors: string[] = []): string {
  const tags = `${marker(connectors)}\n    ${OfflineScript.tag}`;
  return html.includes("<head>")
    ? html.replace("<head>", `<head>\n    ${tags}`)
    : `${tags}\n${html}`;
}

/**
 * The built page, read again only when the file changes. The file is
 * opened once per request, and its time and text come from that one open
 * file, so a rebuild between the two cannot mix them.
 */
export function sidebarPageFile(
  path: string,
  connectors: string[] = [],
): () => string | undefined {
  let cached: { modified: number; html: string } | undefined;
  return () => {
    let descriptor: number;
    try {
      descriptor = openSync(path, "r");
    } catch (error) {
      // Not built yet. Any other failure, such as no permission, throws.
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
      throw error;
    }
    try {
      const modified = fstatSync(descriptor).mtimeMs;
      if (cached?.modified !== modified)
        cached = {
          modified,
          html: markPage(readFileSync(descriptor, "utf8"), connectors),
        };
      return cached.html;
    } finally {
      closeSync(descriptor);
    }
  };
}

/** Answers a page's route: the marked page, or why there is none. `label` names it in the answer. */
export function servePage(
  request: Request,
  page: (() => string | undefined) | undefined,
  label: string,
): Response {
  if (request.method !== "GET" && request.method !== "HEAD")
    return refusal(405, "tool_error", "the page is read with GET");
  const html = page?.();
  if (html === undefined)
    return new Response(`The ${label} is not built on this server.`, {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "referrer-policy": "no-referrer",
    },
  });
}
