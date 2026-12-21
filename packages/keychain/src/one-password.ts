import { existsSync } from "node:fs";
import { homedir } from "node:os";

import { z } from "zod/v4";

/** The 1Password service account's token file on the Mac mini. */
const TOKEN_FILE = `${homedir()}/.config/op/atlas-agents.token`;

/** What `op` prints for an item that does not exist. */
const MISSING = /isn't an item/;

const Fields = z.array(
  z.object({ label: z.string(), value: z.string().optional() }),
);

/** Runs `op` with these arguments and this environment. */
export type Op = (
  args: string[],
  environment: Record<string, string>,
) => Promise<{ exitCode: number; output: string; error: string }>;

/** Reads the token file, or undefined when there is none. */
export type TokenFile = () => Promise<string | undefined>;

/** Where an item is kept, and the fields read from it. */
export interface OnePasswordItem {
  vault: string;
  item: string;
  /** Each field's label in 1Password, by the name the reader uses. */
  fields: Record<string, string>;
}

/**
 * Reads an item from 1Password at run time through the agents' service
 * account. The token goes to `op` in its environment, never in its
 * arguments, and nothing read is written anywhere.
 */
export class OnePassword {
  constructor(
    private readonly op: Op = OnePassword.run,
    private readonly token: TokenFile = OnePassword.tokenFile,
  ) {}

  /** Where an item lives, in words a person can follow. */
  static describe({ vault, item, fields }: OnePasswordItem): string {
    const labels = Object.values(fields);
    const last = labels.pop();
    const listed = labels.length ? `${labels.join(", ")} and ${last}` : last;
    return `1Password, vault ${vault}, item "${item}", fields ${listed}`;
  }

  /**
   * The item's fields by the reader's names, or undefined when the item is
   * missing or a field is empty. Throws when 1Password cannot be asked.
   */
  async read(
    where: OnePasswordItem,
  ): Promise<Record<string, string> | undefined> {
    const token = (await this.token())?.trim();
    if (!token) throw new Error("the 1Password service account has no token");
    const labels = Object.values(where.fields);
    const { exitCode, output, error } = await this.op(
      [
        "item",
        "get",
        where.item,
        "--vault",
        where.vault,
        "--reveal",
        "--format",
        "json",
        "--fields",
        labels.map((label) => `label=${label}`).join(","),
      ],
      { OP_SERVICE_ACCOUNT_TOKEN: token },
    );
    if (exitCode !== 0) {
      if (MISSING.test(error)) return undefined;
      throw new Error("1Password could not be read");
    }
    const parsed = Fields.safeParse(OnePassword.#list(output));
    if (!parsed.success) throw new Error("1Password answered in another form");
    const found: Record<string, string> = {};
    for (const [name, label] of Object.entries(where.fields)) {
      const value = parsed.data.find((field) => field.label === label)?.value;
      if (!value?.trim()) return undefined;
      found[name] = value.trim();
    }
    return found;
  }

  /** One field comes back as an object, several as a list. */
  static #list(output: string): unknown {
    try {
      const json: unknown = JSON.parse(output);
      return Array.isArray(json) ? json : [json];
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: read() turns undefined into its own error, and this one can quote a secret
    } catch {
      return undefined;
    }
  }

  /** The service account's token, or undefined without the file. */
  static async tokenFile(): Promise<string | undefined> {
    const file = Bun.file(TOKEN_FILE);
    return (await file.exists()) ? file.text() : undefined;
  }

  /**
   * Runs 1Password's `op`, or another `program` in the specs. Only its
   * error text is kept, and only to tell a missing item from a failure.
   */
  static async run(
    args: string[],
    environment: Record<string, string>,
    program = OnePassword.program(),
  ) {
    const child = Bun.spawn([program, ...args], {
      env: { PATH: "/usr/bin:/bin", HOME: homedir(), ...environment },
      stdin: "ignore",
      stdout: "pipe",
      stderr: "pipe",
      timeout: 20_000,
    });
    const [output, error] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
    ]);
    return { exitCode: await child.exited, output, error };
  }

  /** `op` from Homebrew, where the Mac mini has it, or else the PATH's. */
  static program(): string {
    const places = ["/opt/homebrew/bin/op", "/usr/local/bin/op"];
    return places.find((place) => existsSync(place)) ?? Bun.which("op") ?? "op";
  }
}

/**
 * Jira's API token, as the owner keeps it: an API Credential item, whose
 * hostname is the site, username the account email and credential the token.
 */
export const JIRA_ITEM: OnePasswordItem = {
  vault: "Agents",
  item: "Atlas Jira",
  fields: { site: "hostname", email: "username", token: "credential" },
};
