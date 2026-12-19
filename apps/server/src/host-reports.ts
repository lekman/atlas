// biome-ignore-all lint/suspicious/noUnsafeDeclarationMerging: baseline in architecture.json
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
/** Reads the stored reports. */
export class HostReports {
  /**
   * The reports in a stored document, a map by host name. Anything else, such
   * as a list, and any entry that does not parse, is left out, so a list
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
    if (hosts && typeof hosts === "object" && !Array.isArray(hosts)) {
      for (const [host, value] of Object.entries(hosts)) {
        const entry = Entry.safeParse(value);
        if (entry.success) out.hosts[host] = entry.data;
      }
    }
    return out;
  }
}
