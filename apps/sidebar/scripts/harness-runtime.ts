/**
 * What the harnesses share: the VS Code view's content security policy,
 * the stand-in `window.claude` that answers the local server's tools and
 * the connectors with invented data, and the wrapper that puts a built page
 * inside both, as `Atlas.page` in the planner extension does. The tools'
 * answers are in `harness-tools-sidebar.ts` and `harness-tools-console.ts`.
 */
import { consoleTools } from "./harness-tools-console";
import { sidebarTools } from "./harness-tools-sidebar";

/** The nonce the VS Code view's wrapper adds to every script tag. */
export const nonce = "harness";
/** The VS Code view's content security policy, as `Atlas.page` in the planner extension builds it. */
export const csp = [
  "default-src 'none'",
  "img-src https: data:",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "font-src https://fonts.gstatic.com data:",
  `script-src 'nonce-${nonce}' https://cdnjs.cloudflare.com`,
].join("; ");
/**
 * The runtime stand-in, run in the page: it answers the local server's tools
 * and the connectors with invented data, and fails every other tool as a
 * connector this view does not have.
 */
export const shim = `(() => {
  const docs = new Map();
  const listeners = new Map();
  const snap = (path) => ({ id: path, exists: docs.has(path), data: () => docs.get(path) ?? null });
  const tools = {${sidebarTools}${consoleTools}
  };
  // window.__offline makes the local server unreachable, as on the phone.
  const mcp = {
    callTool: async (server, tool, args) => {
      if (window.__offline && server === "host:dashboard") throw { code: "server_not_connected" };
      // window.__refuse names a tool the page's manifest does not declare.
      if (window.__refuse === tool) throw { code: "not_in_manifest" };
      (window.__calls = window.__calls || []).push({ server, tool, args });
      const answer = tools[server + "/" + tool];
      if (!answer) throw { code: "not_granted" };
      return answer(args);
    },
    watchTool(server, tool, args, onEvent) {
      mcp.callTool(server, tool, args).then(
        (result) => onEvent({ type: "data", result }),
        (error) => onEvent({ type: "error", error }));
      return () => {};
    },
  };
  const db = { doc: (path) => ({
    get: async () => snap(path),
    set: async (data) => { docs.set(path, data); for (const fn of listeners.get(path) ?? []) fn(snap(path)); },
    delete: async () => { docs.delete(path); },
    onSnapshot: (next) => {
      if (!listeners.has(path)) listeners.set(path, new Set());
      listeners.get(path).add(next); next(snap(path));
      return () => listeners.get(path).delete(next);
    } }) };
  // window.__host, set before this runs, plays the VS Code extension's host:
  // a mode makes the page a details tab, and openDetails records each ref,
  // failing while window.__hostRefuses is set.
  const host = window.__host && { ...window.__host, openDetails: async (ref) => {
    (window.__opened = window.__opened || []).push(ref);
    if (window.__hostRefuses) throw { code: "upstream_error" };
    return null;
  } };
  window.claude = { use: (name) => name === "mcp" ? Promise.resolve(mcp)
    : name === "db" ? Promise.resolve(db)
    : name === "host" && host ? Promise.resolve(host) : Promise.reject({ code: "not_granted" }) };
  window.__docs = docs;
})();`;

/** A built page as the VS Code view wraps it, with `before` run ahead of the stand-in. */
export function wrapPage(source: string, before = ""): string {
  const body = source
    .replace(/^\s*<!doctype html>/i, "")
    .replace(/<script(?![^>]*\bnonce=)/gi, `<script nonce="${nonce}"`);
  return [
    "<!doctype html>",
    '<html><head><meta charset="utf-8">',
    `<meta http-equiv="Content-Security-Policy" content="${csp}">`,
    before && `<script nonce="${nonce}">${before}</script>`,
    `<script nonce="${nonce}">${shim}</script>`,
    "</head><body>",
    body,
    "</body></html>",
  ]
    .filter(Boolean)
    .join("\n");
}
