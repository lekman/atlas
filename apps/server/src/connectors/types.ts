/** The services Atlas signs in to itself. */
export type ConnectorId = "github" | "github-second" | "jira" | "monday";

/** What a connector signs in with, by field name. It never leaves the server once saved. */
export type Credential = Record<string, string>;

/** One value the Settings screen asks for. */
export interface CredentialField {
  name: string;
  label: string;
  /** A secret is typed into a password box. */
  secret: boolean;
}

/** Sends one request; the specs give a stand-in. */
export type Send = (url: string, init: RequestInit) => Promise<Response>;

/** One service: what it asks for, how to try it, and the tools the pages call on it. */
export interface Connector {
  id: ConnectorId;
  name: string;
  fields: CredentialField[];
  /** Signs in, and returns the name of the account. Throws `ConnectorFailure`. */
  check(credential: Credential, send: Send): Promise<string>;
  /** The claude.ai connector whose tools it answers. Two sign-ins may share one. */
  serves?: string;
  /** Whether this sign-in reaches what the arguments ask about. Always, when left out. */
  reaches?(
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
  ): Promise<boolean>;
  /** Answers a tool as the claude.ai connector does, or undefined for a tool it does not have. */
  call?(
    tool: string,
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
  ): Promise<unknown>;
}

/** Keeps credentials. */
export interface CredentialStore {
  read(id: ConnectorId): Promise<Credential | undefined>;
  write(id: ConnectorId, credential: Credential): Promise<void>;
  remove(id: ConnectorId): Promise<void>;
}

/** What the Settings screen shows for a connector. It never holds a credential. */
export interface ConnectorState {
  id: ConnectorId;
  name: string;
  fields: CredentialField[];
  connected: boolean;
}

/** Why a connector did not answer, with a code the page's runtime knows. */
export class ConnectorFailure extends Error {
  override readonly name = "ConnectorFailure";
  constructor(
    readonly code: "connect_in_settings" | "server_unavailable" | "tool_error",
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}
