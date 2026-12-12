import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Where the server reads pull requests for the cards on references. */
export interface PullRequestSettings {
  /** The GitHub command line. */
  command: string;
  /** gh-events' configuration, which names each account and the owners it reads. */
  accountsFile: string;
}

/** The pull request settings, when they are on. */
export interface PullRequestConfiguration {
  /**
   * On whenever GitHub state is (`ATLAS_GITHUB_STATE_DIR`), unless
   * `ATLAS_PULL_REQUESTS=off`. The command is `ATLAS_GITHUB_COMMAND`, else
   * the first `gh` Homebrew installs, since a launch agent's PATH has
   * neither folder. The accounts file is `ATLAS_GITHUB_ACCOUNTS_FILE`, else
   * `~/.config/gh-events/config.json`.
   */
  pullRequests?: PullRequestSettings;
}

const knownCommands = ["/opt/homebrew/bin/gh", "/usr/local/bin/gh"];

/** Reads the pull request settings from the environment. */
export class PullRequestConfigurations {
  /** The settings, or none when GitHub state is off or they are turned off. */
  static read(
    environment: Record<string, string | undefined>,
    exists: (path: string) => boolean = existsSync,
    home: string = homedir(),
  ): PullRequestConfiguration {
    if (!environment.ATLAS_GITHUB_STATE_DIR?.trim()) return {};
    if (environment.ATLAS_PULL_REQUESTS?.trim() === "off") return {};
    const command =
      environment.ATLAS_GITHUB_COMMAND?.trim() ||
      knownCommands.find((path) => exists(path)) ||
      "gh";
    const accountsFile =
      environment.ATLAS_GITHUB_ACCOUNTS_FILE?.trim() ||
      join(home, ".config", "gh-events", "config.json");
    return { pullRequests: { command, accountsFile } };
  }
}
