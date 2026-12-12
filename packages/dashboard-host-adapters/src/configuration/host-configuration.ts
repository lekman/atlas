import { stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  type ClientMaps,
  ClientMapsShape,
  type Configuration,
} from "@atlas/dashboard-host";
import { RealPath } from "./real-path";

/** Where the configuration and the vault are, as the environment gave them. */
export interface HostConfigurationSettings {
  /** DASHBOARD_HOME: the configuration folder; the code folder when empty or left out. */
  configurationFolder?: string;
  /** DASHBOARD_VAULT: the vault; the configuration folder's parent when empty or left out. */
  vault?: string;
  /** The folder the host's code is in (apps/dashboard-host). */
  codeFolder: string;
  /** The home folder, for `~`. */
  home: string;
}

/**
 * host_config.py: the configuration folder (commander.json, tasks.json,
 * feeds.json, jira.json, clients.json), the vault and its Dashboard.md, and
 * clients.json read again whenever its modification time changes.
 */
export class HostConfiguration implements Configuration {
  /** The vault's Dashboard.md. */
  readonly dashboard: string;
  private clientsAt: number | null = null;
  private clientsValue: ClientMaps | null = null;

  /**
   * @param folder the configuration folder, already resolved
   * @param vault the vault, already resolved
   */
  constructor(
    readonly folder: string,
    readonly vault: string,
  ) {
    this.dashboard = join(vault, "Dashboard.md");
  }

  /** The folders from the settings: `~` expanded and links followed, as Path.expanduser().resolve(). */
  static fromSettings(settings: HostConfigurationSettings): HostConfiguration {
    const folder = RealPath.of(
      settings.configurationFolder || settings.codeFolder,
      settings.home,
    );
    const vault = RealPath.of(settings.vault || dirname(folder), settings.home);
    return new HostConfiguration(folder, vault);
  }

  /** A file in the configuration folder. */
  file(name: string): string {
    return join(this.folder, name);
  }

  /** clients.json, read again when it changes. A missing file gives empty maps. */
  async clients(): Promise<ClientMaps> {
    const path = this.file("clients.json");
    let modified: number | null = null;
    try {
      modified = (await stat(path)).mtimeMs;
    } catch (error) {
      if (!(error instanceof Error && "code" in error)) throw error;
    }
    if (this.clientsValue === null || modified !== this.clientsAt) {
      const raw =
        modified === null ? {} : JSON.parse(await Bun.file(path).text());
      this.clientsValue = ClientMapsShape.of(raw);
      this.clientsAt = modified;
    }
    return this.clientsValue;
  }
}
