import { expect, test } from "bun:test";
import { verify } from "node:crypto";

import { GithubTokens } from "./github-tokens";
import { inventedGithub, pem, publicKey } from "./tests/github";

const noon = Date.parse("2026-12-17T12:00:00Z");
const credential = { login: "robin", clientId: "Iv1.example", privateKey: pem };

test("the app proves itself with its key, and the proof names it for nine minutes", async () => {
  const { asked, send } = inventedGithub(["Halcyon-Labs"]);
  const tokens = new GithubTokens(credential, send, () => noon);
  expect(await tokens.owners()).toEqual(["halcyon-labs"]);
  const [head = "", body = "", signature = ""] =
    asked[0]?.authorization.replace("Bearer ", "").split(".") ?? [];
  expect(
    verify(
      "RSA-SHA256",
      Buffer.from(`${head}.${body}`),
      publicKey,
      Buffer.from(signature, "base64url"),
    ),
  ).toBe(true);
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  expect(claims.iss).toBe("Iv1.example");
  expect(claims.exp - claims.iat).toBe(9 * 60);
});

test("one token serves an owner until shortly before it ends", async () => {
  const { asked, send } = inventedGithub(["halcyon-labs", "kestrel"]);
  let now = noon;
  const tokens = new GithubTokens(credential, send, () => now);
  const made = () =>
    asked.filter(({ path }) => path.endsWith("access_tokens")).length;
  expect(await tokens.token("Kestrel")).toBe("token 2");
  await tokens.token("kestrel");
  expect(made()).toBe(1);
  now += 56 * 60_000;
  await tokens.token("kestrel");
  expect(made()).toBe(2);
  expect(tokens.token("elsewhere")).rejects.toThrow("not installed on");
});

test("a key pasted on one line works, and part of one is refused without quoting it", () => {
  expect(GithubTokens.key(pem.replaceAll("\n", "")).type).toBe("private");
  for (const bad of ["", "secret", pem.slice(0, 400)])
    expect(() => GithubTokens.key(bad)).toThrow("not a whole .pem file");
});

test("a text made to be slow to read is refused at once", () => {
  const started = performance.now();
  const text = "-----BEGIN PRIVATE KEY-----a".repeat(20_000);
  expect(() => GithubTokens.key(text)).toThrow("not a whole .pem file");
  expect(performance.now() - started).toBeLessThan(1000);
});
