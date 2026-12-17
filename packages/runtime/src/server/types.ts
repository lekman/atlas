/** The options, constants and shared shapes of the server runtime. */
import type { DocSnapshot } from "../types";

/** The one tool server the Atlas server stands in for. */
export const DASHBOARD_SERVER = "host:dashboard";

/**
 * The meta tag the server adds to the page it serves:
 * `<meta name="atlas-runtime" content="server" data-connectors="monday.com">`.
 */
export const SERVER_MARKER = 'meta[name="atlas-runtime"]';

/** The part of `EventSource` the runtime uses. */
export interface ServerStream {
  addEventListener(
    type: string,
    listener: (event: { data?: string }) => void,
  ): void;
  close(): void;
}

/** How the server runtime reaches the Atlas server. */
export interface ServerRuntimeOptions {
  /** The server's origin, as `https://atlas.example`. */
  base: string;
  fetch?: typeof fetch;
  /** The connectors the server answers for, by their names in claude.ai. None by default. */
  connectors?: readonly string[];
  /**
   * Opens the server's event stream, or null where there is none. By
   * default an `EventSource` when the page has one.
   */
  openStream?: (url: string) => ServerStream | null;
  /** How often followed documents are read again when there is no stream. */
  pollMilliseconds?: number;
}

/** A JSON request to the server; rejects with a `RuntimeError`. */
export type ServerRequest = (
  method: string,
  path: string,
  body?: unknown,
) => Promise<unknown>;

/** A stored document as the server answers for it. */
export interface StoredAnswer {
  exists: boolean;
  data: unknown;
  version: number;
}

/** Told each new snapshot of a document it follows. */
export type DocListener = (snapshot: DocSnapshot) => void;

/** What following stored documents needs: where the server is, how to read and how to listen. */
export interface FollowOptions {
  /** The server's origin, with no trailing slash. */
  base: string;
  read: (path: string) => Promise<StoredAnswer>;
  openStream: (url: string) => ServerStream | null;
  pollMilliseconds: number;
}
