/** One value a connector signs in with. */
export interface ConnectorField {
  name: string;
  label: string;
  /** A secret is typed into a password box. */
  secret: boolean;
}

/** A short code, and the service's page to type it on. */
export interface ConnectorConfirmationStep {
  code: string;
  url: string;
}

/** A service the Atlas server signs in to itself. */
export interface ConnectorChoice {
  id: string;
  name: string;
  fields: ConnectorField[];
  /** Whether the server has a sign-in for it. The values themselves never come back. */
  connected: boolean;
  /** What the reader still has to do on the service's own page, while a sign-in waits for it. */
  confirm?: ConnectorConfirmationStep;
  /** Why the last sign-in that waited for the reader did not work. */
  failure?: string;
  /** Where a person keeps the credential, when the server only reads it there. */
  keptIn?: string;
}
