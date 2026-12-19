// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * What this machine's Tailscale knows about every device on the tailnet,
 * read from `tailscale status --json` and `tailscale serve status --json`.
 */
/** One device as Tailscale knows it. */
export interface TailscaleDevice {
  id: string;
  name: string;
  /** The MagicDNS name, without the final dot. */
  dnsName: string;
  addresses: string[];
  os: string;
  online: boolean;
  /** When the tailnet last saw it, ISO 8601, or null while online. */
  lastSeen: string | null;
  /** Whether it is the machine this server runs on. */
  self: boolean;
  /** What this machine serves on the tailnet, for itself only. */
  serveUrls: string[];
}

/** The first label of a MagicDNS name, lower case: `server.tailnet.ts.net.` is `server`. */
export const shortName = (name: string) => name.split(".")[0]!.toLowerCase();

interface StatusPeer {
  ID?: string;
  HostName?: string;
  DNSName?: string;
  TailscaleIPs?: string[];
  OS?: string;
  Online?: boolean;
  LastSeen?: string;
}

/** The devices in `tailscale status --json`, the reader's own only. */
export function devicesFromStatus(
  status: unknown,
  serveUrls: string[] = [],
): TailscaleDevice[] {
  const s = status as {
    Self?: StatusPeer;
    Peer?: Record<string, StatusPeer>;
  } | null;
  if (!s?.Self) return [];
  const device = (peer: StatusPeer, self: boolean): TailscaleDevice => ({
    id: String(peer.ID ?? ""),
    name: shortName(String(peer.DNSName || peer.HostName || "")),
    dnsName: String(peer.DNSName ?? "").replace(/\.$/, ""),
    addresses: (peer.TailscaleIPs ?? []).map(String),
    os: String(peer.OS ?? ""),
    online: self ? true : Boolean(peer.Online),
    lastSeen:
      self || peer.Online || !peer.LastSeen || peer.LastSeen.startsWith("0001")
        ? null
        : String(peer.LastSeen),
    self,
    serveUrls: self ? serveUrls : [],
  });
  return [
    device(s.Self, true),
    ...Object.values(s.Peer ?? {})
      .filter((peer) => peer.OS)
      .map((peer) => device(peer, false)),
  ];
}

/** The https addresses in `tailscale serve status --json`, with their paths. */
export function serveUrlsFromStatus(status: unknown): string[] {
  const web = (
    status as {
      Web?: Record<string, { Handlers?: Record<string, unknown> }>;
    } | null
  )?.Web;
  if (!web) return [];
  const urls: string[] = [];
  for (const [hostPort, site] of Object.entries(web)) {
    const base = `https://${hostPort.replace(/:443$/, "")}`;
    for (const path of Object.keys(site.Handlers ?? {}))
      urls.push(path === "/" ? base : `${base}${path}`);
  }
  return urls.sort();
}

async function runJson(command: string[]): Promise<unknown> {
  const child = Bun.spawn(command, { stdout: "pipe", stderr: "ignore" });
  const text = await new Response(child.stdout).text();
  if ((await child.exited) !== 0) return null;
  try {
    return JSON.parse(text);
  } catch (error) {
    console.warn(`${command.join(" ")} did not print JSON`, error);
    return null;
  }
}

/** This machine's Tailscale devices, read at most once a minute. */
export function tailscaleDevices(command = "tailscale", rememberFor = 60_000) {
  let cached: { at: number; devices: TailscaleDevice[] } | null = null;
  return async (): Promise<TailscaleDevice[]> => {
    if (cached && Date.now() - cached.at < rememberFor) return cached.devices;
    const [status, serve] = await Promise.all([
      runJson([command, "status", "--json"]),
      runJson([command, "serve", "status", "--json"]),
    ]);
    const devices = devicesFromStatus(status, serveUrlsFromStatus(serve));
    cached = { at: Date.now(), devices };
    return devices;
  };
}
