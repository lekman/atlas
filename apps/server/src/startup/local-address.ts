import type { createApi } from "../api";
import type { Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";
import { LocalAddress } from "../local-address";
import { requestLine } from "../request-log";

/** Opens the server's address on the local network, when it is set. */
export class LocalAddressStartup {
  /** The listening server, always over TLS because a token crosses the network, or undefined when it is off. */
  static open(
    { localAddress }: Pick<Configuration, "localAddress">,
    database: AtlasDatabase,
    api: Pick<ReturnType<typeof createApi>, "handle">,
  ) {
    if (!localAddress) return undefined;
    const { hostname, port, certificateFile, keyFile } = localAddress;
    const local = new LocalAddress(database, (request, address) =>
      api.handle(request, address),
    );
    const server = Bun.serve({
      hostname,
      port,
      tls: { cert: Bun.file(certificateFile), key: Bun.file(keyFile) },
      maxRequestBodySize: 1024 * 1024,
      async fetch(request, listener) {
        const at = new Date();
        const address = listener.requestIP(request)?.address;
        const response = await local.answer(request, address);
        const line = requestLine(request, response.status, at, new Date());
        if (line) console.log(line);
        return response;
      },
    });
    console.log(`atlas serves MCP on the local network at ${server.url}`);
    return server;
  }
}
