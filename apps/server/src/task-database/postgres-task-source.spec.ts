import { describe, expect, test } from "bun:test";

import { PostgresTaskSource, postgresTaskSource } from "./postgres-task-source";

describe("PostgresTaskSource", () => {
  test("a source with a read and an item log", () => {
    const source = postgresTaskSource({
      hostname: "127.0.0.1",
      port: 1,
      database: "tasks",
      username: "atlas",
    });
    expect(typeof source.read).toBe("function");
    expect(typeof source.readItemLog).toBe("function");
  });

  test("a read that cannot connect rejects, after asking for the password", async () => {
    let asked = 0;
    const source = PostgresTaskSource.of({
      hostname: "127.0.0.1",
      port: 1,
      database: "tasks",
      username: "atlas",
      password: async () => {
        asked++;
        return "invented-password";
      },
    });
    await expect(source.read()).rejects.toBeDefined();
    expect(asked).toBe(1);
  });
});
