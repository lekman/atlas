import { readFileSync } from "node:fs";

import type { createApi } from "../api";
import type { Configuration } from "../configuration";
import type { AtlasDatabase } from "../database";
import { LocalAddress, type LocalAddressSettings } from "../local-address";
import { requestLine } from "../request-log";

/** How long to wait before trying the address again, in milliseconds. */
const RETRY_MILLISECONDS = 60_000;

/** Opens the server's address on the local network, when it is set. */
export class LocalAddressStartup {
  /**
   * Listens, always over TLS because a token crosses the network. A failure
   * is logged and tried again every minute, so a network that is not up yet
   * never stops the server itself. Returns what stops it, or undefined when
   * it is off.
   */
  static open(
    { localAddress }: Pick<Configuration, "localAddress">,
    database: AtlasDatabase,
    api: Pick<ReturnType<typeof createApi>, "handle">,
    retryMilliseconds = RETRY_MILLISECONDS,
  ) {
    if (!localAddress) return undefined;
    const local = new LocalAddress(database, api.handle);
    let server: Bun.Server<undefined> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const listen = () => {
      try {
        server = LocalAddressStartup.#serve(localAddress, local);
        console.log(`atlas serves MCP on the local network at ${server.url}`);
      } catch (error) {
        console.error("the local network address did not open:", error);
        timer = setTimeout(listen, retryMilliseconds);
      }
    };
    listen();
    return {
      /** Where it listens, or undefined while it could not. */
      url: () => server?.url,
      stop: () => {
        clearTimeout(timer);
        void server?.stop(true);
      },
    };
  }

  static #serve(
    { hostname, port, certificateFile, keyFile }: LocalAddressSettings,
    local: LocalAddress,
  ) {
    return Bun.serve({
      hostname,
      port,
      // Read here, so a missing file is an error now and not at the first call.
      tls: { cert: readFileSync(certificateFile), key: readFileSync(keyFile) },
      maxRequestBodySize: 1024 * 1024,
      // Bun's development error page would show a caller this server's source.
      development: false,
      async fetch(request, listener) {
        const at = new Date();
        const address = listener.requestIP(request)?.address;
        const response = await local.answer(request, address);
        const line = requestLine(request, response.status, at, new Date());
        if (line) console.log(line);
        return response;
      },
      error(error) {
        console.error("a local network request failed:", error);
        return Response.json({ error: "the server failed" }, { status: 500 });
      },
    });
  }
}
