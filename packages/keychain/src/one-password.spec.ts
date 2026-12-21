import { expect, test } from "bun:test";

import { OnePassword, type Op } from "./one-password";

const where = {
  vault: "Agents",
  item: "Atlas Jira",
  fields: { site: "hostname", email: "username", token: "credential" },
};

/** An `op` that answers with these fields, and keeps what it was run with. */
function fake(
  answer: { exitCode?: number; output?: string; error?: string } = {},
) {
  const runs: { args: string[]; environment: Record<string, string> }[] = [];
  const op: Op = async (args, environment) => {
    runs.push({ args, environment });
    return { exitCode: 0, output: "", error: "", ...answer };
  };
  return { op, runs };
}

const fields = JSON.stringify([
  { label: "hostname", value: "https://halcyon.atlassian.net" },
  { label: "username", value: "robin@halcyon.example" },
  { label: "credential", value: " a-token " },
]);

test("an item's fields come back by the reader's names", async () => {
  const { op, runs } = fake({ output: fields });
  const read = await new OnePassword(op, async () => "the token\n").read(where);
  expect(read).toEqual({
    site: "https://halcyon.atlassian.net",
    email: "robin@halcyon.example",
    token: "a-token",
  });
  expect(runs[0]?.args).toContain(
    "label=hostname,label=username,label=credential",
  );
});

test("the service account's token goes in the environment, never in the arguments", async () => {
  const { op, runs } = fake({ output: fields });
  await new OnePassword(op, async () => "the token").read(where);
  expect(runs[0]?.environment).toEqual({
    OP_SERVICE_ACCOUNT_TOKEN: "the token",
  });
  expect(runs[0]?.args.join(" ")).not.toContain("the token");
});

test("a missing item, or an empty field, reads as no credential", async () => {
  const missing = fake({
    exitCode: 1,
    error: `"Atlas Jira" isn't an item in the "Agents" vault.`,
  });
  expect(await new OnePassword(missing.op, async () => "t").read(where)).toBe(
    undefined,
  );
  const empty = fake({
    output: JSON.stringify([
      { label: "hostname", value: "https://halcyon.atlassian.net" },
      { label: "username", value: "robin@halcyon.example" },
      { label: "credential" },
    ]),
  });
  expect(await new OnePassword(empty.op, async () => "t").read(where)).toBe(
    undefined,
  );
});

test("1Password that cannot be asked is an error, and its text is not repeated", async () => {
  const failing = fake({ exitCode: 1, error: "secret detail" });
  const reading = new OnePassword(failing.op, async () => "t").read(where);
  await expect(reading).rejects.toThrow("1Password could not be read");
  const noToken = new OnePassword(fake().op, async () => undefined).read(where);
  await expect(noToken).rejects.toThrow("no token");
  const broken = fake({ output: "not json" });
  await expect(
    new OnePassword(broken.op, async () => "t").read(where),
  ).rejects.toThrow("another form");
});

test("one field comes back as an object, not a list", async () => {
  const { op } = fake({
    output: JSON.stringify({ label: "credential", value: "k" }),
  });
  const one = { vault: "Agents", item: "X", fields: { key: "credential" } };
  expect(await new OnePassword(op, async () => "t").read(one)).toEqual({
    key: "k",
  });
});

test("a person reads where the item is kept", () => {
  expect(OnePassword.describe(where)).toBe(
    `1Password, vault Agents, item "Atlas Jira", fields hostname, username and credential`,
  );
});

test("a person reads a single field's item as one field", () => {
  expect(OnePassword.describe({ ...where, fields: { token: "api_key" } })).toBe(
    `1Password, vault Agents, item "Atlas Jira", field api_key`,
  );
});

test("op is run with the arguments and environment given", async () => {
  const { exitCode, output } = await OnePassword.run(
    ["-c", 'printf "%s %s" "$1" "$OP_SERVICE_ACCOUNT_TOKEN"', "sh", "item"],
    { OP_SERVICE_ACCOUNT_TOKEN: "t" },
    "/bin/sh",
  );
  expect(exitCode).toBe(0);
  expect(output).toBe("item t");
});
