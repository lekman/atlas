import { z } from "zod/v4";

const short = (max: number) => z.string().trim().min(1).max(max);

/** What a host reports about its own network. */
export const NetworkReport = z.object({
  /** When the host collected it, ISO 8601. */
  collectedAt: z.string().max(40),
  localAddresses: z
    .array(z.object({ interface: short(32), address: short(64) }))
    .max(32),
  externalAddress: short(64).nullable(),
  dns: z.array(short(64)).max(16),
  /** The Wi-Fi network's name, or null on a cable or when the system hides it. */
  wifi: short(64).nullable(),
  services: z
    .array(
      z.object({
        label: short(128),
        running: z.boolean(),
        /** The last exit status, when the job is not running. */
        lastExit: z.number().int().nullable().optional(),
      }),
    )
    .max(200),
  ports: z
    .array(
      z.object({
        port: z.number().int().min(1).max(65535),
        address: short(64),
        process: short(64),
      }),
    )
    .max(200),
});
/** A host's network report, as the schema reads it. */
export type NetworkReport = z.infer<typeof NetworkReport>;

/** Each host's latest report, by host name. */
export interface HostReports {
  hosts: Record<string, { reportedAt: string; report: NetworkReport }>;
}

const Entry = z.object({ reportedAt: z.string(), report: NetworkReport });
const Listed = z.object({
  host: z.string().min(1),
  reportedAt: z.string().nullable(),
  report: NetworkReport.nullable(),
});

/** Reads the stored reports, whatever shape the document has. */
export class HostReports {
  /**
   * The reports in a stored document: a map by host name, or the console's
   * list of hosts, from which it keeps the hosts that carry a report.
   * Anything else, and any entry that does not parse, is left out, so a list
   * position never becomes a host's name.
   */
  static parse(text: string | null | undefined): HostReports {
    const out: HostReports = { hosts: {} };
    let data: unknown;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      return out;
    }
    const hosts = (data as { hosts?: unknown } | null)?.hosts;
    if (Array.isArray(hosts)) {
      for (const item of hosts) {
        const listed = Listed.safeParse(item);
        if (listed.success && listed.data.report && listed.data.reportedAt)
          out.hosts[listed.data.host] = {
            reportedAt: listed.data.reportedAt,
            report: listed.data.report,
          };
      }
    } else if (hosts && typeof hosts === "object") {
      for (const [host, value] of Object.entries(hosts)) {
        const entry = Entry.safeParse(value);
        if (entry.success) out.hosts[host] = entry.data;
      }
    }
    return out;
  }
}
