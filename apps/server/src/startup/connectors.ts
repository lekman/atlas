import { JIRA_ITEM, Keychain, OnePassword } from "@atlas/keychain";

import type { Configuration } from "../configuration";
import { ConnectorRoutes } from "../connectors/connector-routes";
import { ConnectorService } from "../connectors/connector-service";
import { GithubApp } from "../connectors/github-app";
import { Jira } from "../connectors/jira";
import { KeptStore } from "../connectors/kept-store";
import { Microsoft365 } from "../connectors/microsoft-365";
import { Monday } from "../connectors/monday";

/**
 * The services the server signs in to itself, with their credentials in the
 * Keychain, except Jira's API token, which it reads from 1Password.
 */
export class ConnectorStartup {
  /**
   * The connectors' routes, and the names the pages may call, when they are
   * on. Off by default, so a demo server never reads the Keychain or 1Password.
   */
  static create({ connectors }: Pick<Configuration, "connectors">) {
    if (!connectors) return undefined;
    const service = new ConnectorService(
      [
        new GithubApp("github", "GitHub"),
        new GithubApp("github-second", "GitHub, second account"),
        new Microsoft365(),
        new Monday(),
        new Jira(),
      ],
      new KeptStore(new Keychain(), {
        jira: () => new OnePassword().read(JIRA_ITEM),
      }),
    );
    return { routes: new ConnectorRoutes(service), names: service.names() };
  }
}
