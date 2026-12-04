import { join } from "node:path";

import { commandLineLauncher, createAccountSwitcher } from "../account-switch";
import type { AccountsConfiguration, Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";
import { commanderWaker } from "../dispatcher-connections";
import { defaultDispatcherSettings } from "../dispatcher-rules";
import { createIdleWatcher, type IdleWatcher } from "../idle-with-work";
import { createRosterSource, readMachines } from "../roster-source";
import { createSessionReader, type SessionReader } from "../session-source";
import { passwordFromCommand } from "../task-database";

/** Commander's roster, the live sessions and the idle watcher, each when configured. */
export interface AgentParts {
  accounts?: AccountsConfiguration;
  roster?: ReturnType<typeof createRosterSource>;
  sessions?: SessionReader;
  idle?: IdleWatcher;
}

/** Wires what Atlas knows about live agents. */
export class AgentStartup {
  /**
   * The roster first, read once, so docked agents take the roster's name
   * for this machine; then the sessions, with the account-switch rule when
   * an accounts file is set; then the idle watcher on those sessions.
   */
  static create(
    configuration: Configuration,
    database: AtlasDatabase,
  ): AgentParts {
    const roster = configuration.rosterFile
      ? createRosterSource({
          path: configuration.rosterFile,
          machines: readMachines(configuration.rosterMachinesFile),
          database,
        })
      : undefined;
    roster?.poll();
    const accounts = configuration.sessions?.accounts;
    const sessions = AgentStartup.sessions(configuration, database, roster);
    const idle = sessions
      ? AgentStartup.idle(configuration, database, sessions)
      : undefined;
    return {
      ...(accounts ? { accounts } : {}),
      ...(roster ? { roster } : {}),
      ...(sessions ? { sessions } : {}),
      ...(idle ? { idle } : {}),
    };
  }

  /** Live agent status from Claude Code's session files: one folder, or one per account. */
  static sessions(
    configuration: Configuration,
    database: AtlasDatabase,
    roster?: { hostName(): string | undefined },
  ): SessionReader | undefined {
    const settings = configuration.sessions;
    if (!settings) return undefined;
    const accounts = settings.accounts;
    const switcher = accounts
      ? createAccountSwitcher({
          database,
          settings: accounts.settings,
          ...(accounts.launcher
            ? { launcher: commandLineLauncher(accounts.launcher) }
            : {}),
        })
      : undefined;
    const host = roster?.hostName();
    return createSessionReader({
      ...(settings.directory ? { directory: settings.directory } : {}),
      ...(accounts
        ? {
            folders: accounts.settings.accounts.map((account) => ({
              account: account.name,
              sessions: join(account.directory, "sessions"),
              projects: join(account.directory, "projects"),
            })),
          }
        : {}),
      database,
      ...(host ? { host } : {}),
      pollSeconds: settings.pollSeconds,
      forgetHours: settings.forgetHours,
      ...(switcher
        ? {
            onUsageLimit: (session, connection) =>
              switcher.handle(session, connection),
          }
        : {}),
    });
  }

  /** Agents idle with open work. The nudge follows the dispatcher file, and is off with the dispatcher. */
  static idle(
    configuration: Configuration,
    database: AtlasDatabase,
    sessions: SessionReader,
  ): IdleWatcher {
    const dispatcher = configuration.dispatcher;
    return createIdleWatcher({
      database,
      sessions,
      settings: (dispatcher?.settings ?? defaultDispatcherSettings)
        .idleWithWork,
      mode: dispatcher?.settings.rules["nudge-idle-with-work"] ?? "off",
      ...(dispatcher?.commander
        ? {
            waker: commanderWaker({
              url: dispatcher.commander.url,
              token: passwordFromCommand(dispatcher.commander.tokenCommand),
            }),
          }
        : {}),
    });
  }
}
