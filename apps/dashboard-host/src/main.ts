/**
 * The dashboard host over stdio, as the Claude desktop app starts it:
 * `bun apps/dashboard-host/src/main.ts`. A thin adapter: the tools are
 * `DashboardHost` from @atlas/dashboard-host-adapters, built from this
 * process's environment. With ATLAS_SERVER_URL, the Atlas server answers
 * the calls instead.
 */
import { homedir } from "node:os";
import { dirname } from "node:path";
import {
  AtlasServerTools,
  DashboardHost,
} from "@atlas/dashboard-host-adapters";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { DashboardMcpServer } from "./mcp-server";
import { HostEnvironment } from "./settings";

const settings = HostEnvironment.settings(process.env, {
  codeFolder: dirname(import.meta.dir),
  workingFolder: process.cwd(),
  bun: process.execPath,
  home: homedir(),
});
// gh, curl and mise are found on this PATH, as the Python host set it for every child.
process.env.PATH = settings.commander.searchPath;
const here = DashboardHost.create(settings);
const { atlasUrl, relayOnly } = settings.commander;
// A relay sends each request on as the page queued it, which the server would not do.
const server = DashboardMcpServer.create(
  atlasUrl && !relayOnly ? AtlasServerTools.create(atlasUrl, here) : here,
);
await server.connect(new StdioServerTransport());
// The Python host ended when its input ended, threads and all; Herdr's event follower must not keep this one alive.
process.stdin.on("end", () => process.exit(0));
