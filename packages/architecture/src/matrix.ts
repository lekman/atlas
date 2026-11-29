import type { Allowance, Role } from "./types";

type Row = Record<Role, Allowance>;

const row = (cells: Partial<Row>): Row => ({
  core: "no",
  domain: "no",
  contracts: "no",
  client: "no",
  design: "no",
  port: "no",
  adapter: "no",
  tooling: "dev",
  app: "no",
  service: "no",
  ...cells,
});

/**
 * Which role may depend on which. A row is the workspace that depends; a
 * column is what it depends on. Dependencies point one way: an app or a
 * service at the top, the shared core at the bottom, and nothing depends on
 * an app or a service.
 */
export class Matrix {
  /** The allowance for every pair of roles. */
  static readonly TABLE: Readonly<Record<Role, Row>> = {
    core: row({ core: "yes" }),
    domain: row({ core: "yes", domain: "yes" }),
    contracts: row({ core: "yes", domain: "types", contracts: "yes" }),
    client: row({
      core: "yes",
      domain: "yes",
      contracts: "yes",
      client: "yes",
      port: "yes",
    }),
    design: row({
      core: "yes",
      domain: "yes",
      contracts: "yes",
      design: "yes",
      port: "yes",
    }),
    port: row({ core: "yes", domain: "types", contracts: "yes", port: "yes" }),
    adapter: row({
      core: "yes",
      domain: "types",
      contracts: "yes",
      port: "yes",
      adapter: "yes",
    }),
    tooling: row({ core: "yes", contracts: "yes", tooling: "yes" }),
    app: row({
      core: "yes",
      domain: "types",
      contracts: "yes",
      client: "yes",
      design: "yes",
      port: "yes",
      adapter: "yes",
    }),
    service: row({
      core: "yes",
      domain: "yes",
      contracts: "yes",
      client: "yes",
      port: "yes",
      adapter: "yes",
    }),
  };

  /** What `from` may do with `to`. */
  static allowance(from: Role, to: Role): Allowance {
    return Matrix.TABLE[from][to];
  }

  /**
   * Whether one dependency is allowed: `typeOnly` for an `import type`,
   * `development` for a development dependency or an import from a spec or
   * a story.
   */
  static allows(
    from: Role,
    to: Role,
    use: { typeOnly: boolean; development: boolean },
  ): boolean {
    const cell = Matrix.allowance(from, to);
    if (cell === "yes") return true;
    if (cell === "types") return use.typeOnly || use.development;
    if (cell === "dev") return use.development;
    return false;
  }
}
