import type { Configuration } from "../configuration";
import { DashboardCache } from "../dashboard-cache";
import {
  createDashboardHost,
  type DashboardHost,
  stdioConnector,
} from "../dashboard-host";
import { HerdrWaitingReader } from "../herdr-waiting";

/** The dashboard server for the sidebar page, and the Herdr reader that polls through it. */
export interface DashboardParts {
  dashboard?: DashboardHost;
  herdr?: HerdrWaitingReader;
}

/** Wires the dashboard host, which starts on its first call, when a dashboard command is set. */
export class DashboardStartup {
  /** Both parts with a dashboard command, and neither without one. */
  static create(
    configuration: Configuration,
    connect = stdioConnector,
  ): DashboardParts {
    if (!configuration.dashboardCommand) return {};
    const dashboard = new DashboardCache(
      createDashboardHost(connect(configuration.dashboardCommand)),
    );
    return { dashboard, herdr: new HerdrWaitingReader({ dashboard }) };
  }
}
