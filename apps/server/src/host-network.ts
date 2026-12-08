/**
 * Each host's network, for the Shields section: what the host reports about
 * itself (local addresses, external address, DNS servers, Wi-Fi network,
 * its own background jobs and the ports it listens on), and what this
 * machine's Tailscale knows about every device on the tailnet.
 *
 * A host reports with `POST /api/hosts/network`. The host is named by the
 * Tailscale node the request comes from, never by the body, so one machine
 * cannot report for another. Only the latest report per host is kept, as
 * the `server/host-network` document; there is no history.
 *
 * `GET /api/hosts/network` gives every host with its latest report and its
 * Tailscale device. Tailscale exit nodes that are not the reader's own
 * devices (they report no operating system) are left out.
 *
 * Reports hold addresses and network names. They stay on this server and
 * the tailnet; they are never logged and never reach the repository.
 */
import { eq, sql } from "drizzle-orm";

import type { AtlasDatabase } from "./database";
import { HostReports, type NetworkReport } from "./host-reports";
import { sidebarDocuments } from "./schema";
import type { TailscaleDevice } from "./tailscale-devices";

export { NetworkReport, HostReports } from "./host-reports";
export {
  devicesFromStatus,
  serveUrlsFromStatus,
  shortName,
  tailscaleDevices,
  type TailscaleDevice,
} from "./tailscale-devices";

/** One host for Shields: its latest report and its Tailscale device. */
export interface HostNetwork {
  host: string;
  reportedAt: string | null;
  report: NetworkReport | null;
  tailscale: TailscaleDevice | null;
}

/**
 * Where the server keeps the hosts' reports. It is its own path, because the
 * console keeps its copy of the `host_network` answer at `board/network`,
 * with the hosts as a list.
 */
const PATH = "server/host-network";

type Stored = HostReports;

/** Keeps each host's latest report and lists the hosts. */
export interface HostNetworkStore {
  /** Keeps a host's latest report. */
  record(host: string, report: NetworkReport, now?: Date): void;
  /** Every host with its latest report and Tailscale device, by name. */
  list(): Promise<HostNetwork[]>;
}

/** The store of the hosts' reports, kept in the database at its own path. */
export function createHostNetwork({
  database,
  devices,
}: {
  database: AtlasDatabase;
  devices: () => Promise<TailscaleDevice[]>;
}): HostNetworkStore {
  const document = (path: string) =>
    database
      .select()
      .from(sidebarDocuments)
      .where(eq(sidebarDocuments.path, path))
      .get()?.data;
  // Only the server writes this path, and only with reports each host sent
  // about itself. The old path is not read: any console can write there.
  const read = (): Stored => HostReports.parse(document(PATH));

  return {
    record(host, report, now = new Date()) {
      const stored = read();
      stored.hosts[host] = { reportedAt: now.toISOString(), report };
      const text = JSON.stringify(stored);
      const updatedAt = now.toISOString();
      database
        .insert(sidebarDocuments)
        .values({ path: PATH, data: text, version: 1, updatedAt })
        .onConflictDoUpdate({
          target: sidebarDocuments.path,
          set: {
            data: text,
            updatedAt,
            version: sql`${sidebarDocuments.version} + 1`,
          },
        })
        .run();
    },
    async list() {
      const stored = read();
      const tailnet = await devices().catch((error: unknown) => {
        console.warn(
          "host network: the Tailscale devices could not be read",
          error,
        );
        return [];
      });
      const names = new Set([
        ...Object.keys(stored.hosts),
        ...tailnet.map((d) => d.name),
      ]);
      return [...names].sort().map((host) => ({
        host,
        reportedAt: stored.hosts[host]?.reportedAt ?? null,
        report: stored.hosts[host]?.report ?? null,
        tailscale: tailnet.find((d) => d.name === host) ?? null,
      }));
    },
  };
}
