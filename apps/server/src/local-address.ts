import type { AtlasDatabase } from "./database";
import { bearerToken, type NodeLookup } from "./identity";
import { everyClient, machineForToken } from "./machines";

/** Where the server listens on the local network, and its certificate. */
export interface LocalAddressSettings {
  /** This machine's own address on the local network. */
  hostname: string;
  port: number;
  /** The certificate's file, in PEM. */
  certificateFile: string;
  /** The certificate's private key file, in PEM. */
  keyFile: string;
}

/** Answers a request, as `api.handle` does. */
type Handle = (
  request: Request,
  address: string | undefined,
) => Promise<Response | null | undefined>;

const PREFIX = "local:";
const PRIVATE =
  /^(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}$/;

/**
 * The server's address for a machine that is not on the tailnet. It serves
 * `/mcp` only, to a token issued for that machine's address and limited to
 * named clients, since the local network does not say who is calling.
 */
export class LocalAddress {
  constructor(
    private readonly database: AtlasDatabase,
    private readonly handle: Handle,
  ) {}

  /** The setting in `ATLAS_LOCAL_ADDRESS` (`10.0.0.5:7443`) with its two files, or nothing when it is off. */
  static read(
    environment: Record<string, string | undefined>,
  ): LocalAddressSettings | undefined {
    const address = environment.ATLAS_LOCAL_ADDRESS?.trim();
    if (!address) return undefined;
    const [hostname = "", port = ""] = address.split(":");
    if (!PRIVATE.test(hostname) || !/^\d{2,5}$/.test(port))
      throw new Error(
        "ATLAS_LOCAL_ADDRESS must be a private address and a port, such as 10.0.0.5:7443",
      );
    const certificateFile = environment.ATLAS_LOCAL_CERTIFICATE?.trim();
    const keyFile = environment.ATLAS_LOCAL_KEY?.trim();
    if (!certificateFile || !keyFile)
      throw new Error(
        "ATLAS_LOCAL_ADDRESS needs ATLAS_LOCAL_CERTIFICATE and ATLAS_LOCAL_KEY",
      );
    return { hostname, port: Number(port), certificateFile, keyFile };
  }

  /** The node a token is bound to for a machine on the local network, or undefined when `target` is not `local:` and an address. */
  static node(target: string): string | undefined {
    const address = target.startsWith(PREFIX) && target.slice(PREFIX.length);
    return address && PRIVATE.test(address) ? target : undefined;
  }

  /** Looks up nodes on the tailnet, and names a local network address after itself. */
  static lookup(tailnet: NodeLookup): NodeLookup {
    return async (address) =>
      PRIVATE.test(address) ? `${PREFIX}${address}` : tailnet(address);
  }

  /** Answers a request that came in on the local network. */
  async answer(
    request: Request,
    address: string | undefined,
  ): Promise<Response> {
    if (new URL(request.url).pathname !== "/mcp")
      return Response.json({ error: "not found" }, { status: 404 });
    const token = bearerToken(request);
    const machine = token ? machineForToken(this.database, token) : undefined;
    const admitted =
      machine &&
      machine.nodeStableId === `${PREFIX}${address}` &&
      !machine.clients.includes(everyClient);
    if (!admitted)
      return Response.json(
        { error: "this address needs a token issued for this machine" },
        { status: 401 },
      );
    return (
      (await this.handle(request, address)) ??
      Response.json({ error: "not found" }, { status: 404 })
    );
  }
}
