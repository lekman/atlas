/** One value a connector signs in with. */
export interface ConnectorField {
  name: string;
  label: string;
  /** A secret is typed into a password box. */
  secret: boolean;
}

/** A service the Atlas server signs in to itself. */
export interface ConnectorChoice {
  id: string;
  name: string;
  fields: ConnectorField[];
  /** Whether the server has a sign-in for it. The values themselves never come back. */
  connected: boolean;
}
