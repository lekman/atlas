/** The services Atlas signs in to itself. */
export type ConnectorId =
  | "github"
  | "github-second"
  | "jira"
  | "microsoft-365"
  | "monday";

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

/** What the person does to finish a sign-in on the service's own page. */
export interface Confirmation {
  /** Typed on that page. It is short-lived, and of no use without the person's own account. */
  code: string;
  url: string;
}

/** A sign-in that waits for the person. */
export interface StartedSignIn extends Confirmation {
  /** Waits until the person is done, and returns what to save. */
  finish(signal: AbortSignal): Promise<Credential>;
}

/** One service: what it asks for, how to try it, and the tools the pages call on it. */
export interface Connector {
  id: ConnectorId;
  name: string;
  fields: CredentialField[];
  /**
   * Where a person keeps the credential outside Atlas, which only reads it
   * there. Settings then shows this place, and no boxes to type it in.
   */
  keptIn?: string;
  /** Signs in, and returns the name of the account. Throws `ConnectorFailure`. */
  check(credential: Credential, send: Send): Promise<string>;
  /** Starts a sign-in that the person finishes on the service's own page. */
  begin?(credential: Credential, send: Send): Promise<StartedSignIn>;
  /** The claude.ai connector whose tools it answers. Two sign-ins may share one. */
  serves?: string;
  /** Whether this sign-in reaches what the arguments ask about. Always, when left out. */
  reaches?(
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
  ): Promise<boolean>;
  /**
   * Answers a tool as the claude.ai connector does, or undefined for a tool
   * it does not have. `save` keeps a credential that the service renewed.
   */
  call?(
    tool: string,
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
    save: (renewed: Credential) => Promise<void>,
  ): Promise<unknown>;
}

/** Keeps credentials. */
export interface CredentialStore {
  read(id: ConnectorId): Promise<Credential | undefined>;
  write(id: ConnectorId, credential: Credential): Promise<void>;
  remove(id: ConnectorId): Promise<void>;
  /** Whether a credential is read again each time, and never held in memory. */
  live?(id: ConnectorId): boolean;
}

/** What the Settings screen shows for a connector. It never holds a credential. */
export interface ConnectorState {
  id: ConnectorId;
  name: string;
  fields: CredentialField[];
  connected: boolean;
  /** Where a person keeps the credential, when Atlas only reads it. */
  keptIn?: string;
  /** What the person still has to do, while a sign-in waits for them. */
  confirm?: Confirmation;
  /** Why the last sign-in that waited for the person did not work. */
  failure?: string;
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
