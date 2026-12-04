/**
 * A stand-in for Bun's SQL client: `begin` runs the callback with a tagged
 * template that records each statement and answers from a queue of rows.
 */
import type { SQL } from "bun";

/** The fake client, the statements it was given, and their parameters. */
export interface FakeSql {
  sql: SQL;
  statements: string[];
  parameters: unknown[][];
}

/** A fake client that answers the statements, in order, with `answers`; a statement past the end gets no rows. */
export function fakeSql(answers: readonly unknown[][]): FakeSql {
  const statements: string[] = [];
  const parameters: unknown[][] = [];
  let next = 0;
  const transaction = async (
    strings: TemplateStringsArray,
    ...values: unknown[]
  ) => {
    statements.push(strings.join("?").replace(/\s+/g, " ").trim());
    parameters.push(values);
    if (/^SET /.test(statements.at(-1) ?? "")) return [];
    return answers[next++] ?? [];
  };
  const sql = {
    begin: (callback: (t: typeof transaction) => Promise<unknown>) =>
      callback(transaction),
  } as unknown as SQL;
  return { sql, statements, parameters };
}
