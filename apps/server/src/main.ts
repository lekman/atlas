/**
 * Starts the Atlas server. The log holds methods, paths, statuses and
 * counts only, never the text of a record or an event.
 */
import {
  SampleCommanderDay,
  SampleStats,
  sampleDataset,
} from "@atlas/fixtures";
import webApp from "@atlas/web/index.html";

import rootPackage from "../../../package.json" with { type: "json" };
import { createApi } from "./api";
import { readConfiguration } from "./configuration";
import { openDatabase } from "./database";
import { createHostNetwork, tailscaleDevices } from "./host-network";
import { refuseMcpMethod } from "./mcp-method";
import { requestLine } from "./request-log";
import { AgentStartup } from "./startup/agents";
import { BackupStartup } from "./startup/backup";
import { ConnectorStartup } from "./startup/connectors";
import { DashboardStartup } from "./startup/dashboard";
import { GithubStartup } from "./startup/github";
import { LocalAddressStartup } from "./startup/local-address";
import { MessageStartup } from "./startup/messages";
import { PageStartup } from "./startup/pages";
import { ReportStartup } from "./startup/reports";
import { SeedStartup } from "./startup/seed";
import { TaskStartup } from "./startup/tasks";

const configuration = readConfiguration();
const database = openDatabase(configuration.databasePath);

await SeedStartup.run(configuration, database, sampleDataset);

// The task database, when configured. The first read finishes (or fails)
// before the server listens, so the first page already has the tasks.
const tasks = TaskStartup.cache(configuration);
if (tasks) {
  await tasks.refresh();
  tasks.start();
}

// GitHub state, its dispatcher and the pull request cards; then the agents.
const {
  dispatcher: signalDispatcher,
  github,
  pullRequests,
} = GithubStartup.create(configuration, database);
const { accounts, roster, sessions, idle } = AgentStartup.create(
  configuration,
  database,
);

// The dashboard MCP server for the sidebar page, and the Herdr reader on it.
const { dashboard, herdr } = DashboardStartup.create(configuration);

// The Star Map's stats and the day report's day, invented on the invented dataset.
const reports = ReportStartup.routes(configuration, database, {
  stats: SampleStats.input,
  day: SampleCommanderDay.evening,
});

const connectors = ConnectorStartup.create(configuration);
const backup = BackupStartup.create(configuration, database);

// Every start is a new build, so open pages reload when they reconnect.
const build = `${rootPackage.version}-${Date.now().toString(36)}`;
const api = createApi({
  database,
  version: rootPackage.version,
  build,
  requireTokens: configuration.requireTokens,
  fakeDevelopment: configuration.fakeDevelopment,
  backupStatusFile: configuration.backupStatusFile,
  ...(backup ? { backup } : {}),
  ...(tasks ? { tasks } : {}),
  ...(github ? { github } : {}),
  ...(pullRequests ? { pullRequests } : {}),
  ...(sessions ? { sessions } : {}),
  ...(roster ? { roster } : {}),
  ...(signalDispatcher ? { dispatcher: signalDispatcher } : {}),
  ...MessageStartup.options(configuration),
  ...(idle ? { idle } : {}),
  ...(dashboard ? { dashboard } : {}),
  ...(herdr ? { herdr } : {}),
  hostNetwork: createHostNetwork({ database, devices: tailscaleDevices() }),
  ...(connectors ? { connectors: connectors.routes } : {}),
  ...PageStartup.options(configuration, connectors?.names),
});
// Answers to agents' questions go out, and their delivery is read back,
// every 30 seconds, besides straight after each answer.
if (configuration.messages) {
  void api.questions.deliver();
  api.questions.start(30);
}
github?.poll();
github?.start();
roster?.start();
sessions?.poll();
sessions?.start();
idle?.check();
idle?.start();
backup?.start();
herdr?.start();

const server = Bun.serve({
  hostname: configuration.hostname,
  port: configuration.port,
  // The event stream stays open; Bun's default idle timeout would cut it.
  idleTimeout: 0,
  // Bun bundles the web app once at start, minified, rather than on each request.
  development: false,
  routes: { "/": webApp },
  async fetch(request, server) {
    const at = new Date();
    const address = server.requestIP(request)?.address;
    const response =
      refuseMcpMethod(request) ??
      (await reports.handle(request, address)) ??
      (await api.handle(request, address)) ??
      new Response("Not found", { status: 404 });
    const line = requestLine(request, response.status, at, new Date());
    if (line) console.log(line);
    return response;
  },
});

console.log(
  `atlas ${rootPackage.version} listening on ${server.url}, tokens ${configuration.requireTokens ? "required" : "optional"}, tasks from ${tasks ? "the task database" : "SQLite"}${github ? ", GitHub state from gh-events" : ""}${signalDispatcher ? ", dispatcher on" : ""}${sessions ? ", agent status from Claude Code sessions" : ""}${herdr ? " and Herdr" : ""}${idle ? `, idle-with-work nudges ${configuration.dispatcher?.settings.rules["nudge-idle-with-work"] ?? "off"}` : ""}${configuration.messages ? ", answers to agents through the tasks server" : ""}${accounts ? `, ${accounts.settings.accounts.length} accounts, switch ${accounts.settings.mode}` : ""}${configuration.fakeDevelopment ? ", development tracking fake" : ""}${configuration.sidebarFile ? ", sidebar page on" : ""}${configuration.consoleFile ? ", console page on" : ""}${dashboard ? ", dashboard server for the sidebar" : ""}`,
);

const local = LocalAddressStartup.open(configuration, database, api);

function shutdown() {
  tasks?.stop();
  github?.stop();
  sessions?.stop();
  idle?.stop();
  herdr?.stop();
  api.close();
  void dashboard?.close();
  server.stop();
  local?.stop();
  database.$client.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
