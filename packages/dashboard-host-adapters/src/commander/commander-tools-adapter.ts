import {
  type Clock,
  CommanderTools,
  type Configuration,
  type Log,
  type TaskDatabase,
  type WorklistSource,
} from "@atlas/dashboard-host";
import { AtlasCurl } from "./atlas-curl";
import { AtlasHttp } from "./atlas-http";
import { CommanderHttp } from "./commander-http";
import { FinanceFilesOnDisk } from "./finance-files";
import { GitHubCli } from "./github-cli";
import { RandomIdentifiers } from "./random-identifiers";
import { ReleaseBridge } from "./release-bridge";

/** What the Commander tools need to know about where they run. The caller reads the environment. */
export interface CommanderSettings {
  /** DASHBOARD_RELAY_ONLY=1: send items as the page queued them, and refuse triage. */
  relayOnly: boolean;
  /** The PATH gh, curl and the release check are found on ("/opt/homebrew/bin:/usr/local/bin:" + PATH). */
  searchPath: string;
  /** The environment gh, curl and the release check run with (HOME and gh's sign-in). */
  environment: Record<string, string | undefined>;
  /** day.json, which names the finance pack: COMMANDER_DAY_CONFIG, or ~/.claude/commander/day.json. */
  dayConfiguration: string;
  /** The home folder "~" stands for in the finance pack's path. */
  home: string;
  /** ATLAS_SERVER_URL: the Atlas server, used instead of atlas.json. */
  atlasUrl?: string;
  /** The Python that runs release_state.py; /usr/bin/python3 when not given. */
  python?: string;
}

/** The ports other areas build, which the Commander tools share. */
export interface CommanderSharedPorts {
  tasks: TaskDatabase;
  worklist: WorklistSource;
  configuration: Configuration;
  clock: Clock;
  log: Log;
}

/** Builds the Commander tools on the real Commander, Atlas server, GitHub, release check and files. */
export class CommanderToolsAdapter {
  /** The tools, with commander.json, atlas.json and release_state.py read from the configuration folder. */
  static create(
    settings: CommanderSettings,
    shared: CommanderSharedPorts,
  ): CommanderTools {
    const { configuration } = shared;
    const curl = new AtlasCurl(settings.searchPath, settings.environment);
    return new CommanderTools({
      ...shared,
      commander: new CommanderHttp(configuration.file("commander.json")),
      atlas: new AtlasHttp(
        configuration.file("atlas.json"),
        curl,
        settings.atlasUrl,
      ),
      github: new GitHubCli(settings.searchPath, settings.environment),
      identifiers: new RandomIdentifiers(),
      finance: new FinanceFilesOnDisk(settings.dayConfiguration, settings.home),
      release: new ReleaseBridge(
        configuration.folder,
        settings.searchPath,
        settings.environment,
        settings.python,
      ),
      relayOnly: settings.relayOnly,
    });
  }
}
