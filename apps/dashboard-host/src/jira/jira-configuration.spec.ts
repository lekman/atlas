import { expect, test } from "bun:test";

import { JiraConfiguration } from "./jira-configuration";

const fails = (message: string) => () => Promise.reject(new Error(message));
const gives = (value: unknown) => () => Promise.resolve(value);

function read(saved: () => Promise<unknown>, file: () => Promise<unknown>) {
  const warnings: string[] = [];
  const warn = (line: string) => void warnings.push(line);
  return { answer: JiraConfiguration.read({ saved, file, warn }), warnings };
}

test("a saved sign-in wins, and jira.json serves without one", async () => {
  expect(await read(gives("saved"), gives("file")).answer).toBe("saved");
  expect(await read(gives(undefined), gives("file")).answer).toBe("file");
  await expect(read(gives(undefined), fails("no file")).answer).rejects.toThrow(
    "no file",
  );
});

test("a 1Password that cannot be read leaves jira.json in use, and is the reason given when there is none", async () => {
  const { answer, warnings } = read(fails("locked"), gives("file"));
  expect(await answer).toBe("file");
  expect(warnings).toHaveLength(1);
  await expect(read(fails("locked"), fails("no file")).answer).rejects.toThrow(
    "locked",
  );
});
