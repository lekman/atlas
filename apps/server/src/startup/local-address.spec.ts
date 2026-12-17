import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { openDatabase } from "../database";
import { issueMachineToken } from "../machines";
import { LocalAddressStartup } from "./local-address";

let folder = "";
const file = (name: string) => join(folder, name);

// The certificate is made for each run, so no private key is ever in the repository.
beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "atlas-local-"));
  const made = Bun.spawnSync([
    "openssl",
    ...["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1"],
    ...["-subj", "/CN=localhost"],
    ...["-keyout", file("key.pem"), "-out", file("certificate.pem")],
  ]);
  expect(made.exitCode).toBe(0);
});
afterAll(() => rm(folder, { recursive: true }));

test("listens over TLS only, and lets nobody in without a token", async () => {
  const database = openDatabase(":memory:");
  const handle = async () => new Response("served");
  expect(LocalAddressStartup.open({}, database, { handle })).toBeUndefined();
  const server = LocalAddressStartup.open(
    {
      localAddress: {
        hostname: "127.0.0.1",
        port: 0,
        certificateFile: file("certificate.pem"),
        keyFile: file("key.pem"),
      },
    },
    database,
    { handle },
  );
  const url = server?.url();
  if (!server || !url) throw new Error("the server did not open");
  const ask = async (path: string, token?: string) => {
    const answer = await fetch(new URL(path, url), {
      method: "POST",
      ...(token && { headers: { authorization: `Bearer ${token}` } }),
      tls: { rejectUnauthorized: false },
    });
    return answer.status;
  };
  try {
    expect(url.protocol).toBe("https:");
    expect(await ask("/mcp")).toBe(401);
    expect(await ask("/api/agents")).toBe(404);
    const nodeStableId = "local:127.0.0.1";
    const machine = { id: "desk", nodeStableId, clients: ["kestrel"] };
    expect(await ask("/mcp", issueMachineToken(database, machine))).toBe(200);
    const plain = `http://127.0.0.1:${url.port}/mcp`;
    const answered = await fetch(plain).then(
      (answer) => answer.ok,
      () => false,
    );
    expect(answered).toBe(false);
  } finally {
    server.stop();
  }
});

test("an address that cannot open is tried again, and stops nothing else", async () => {
  const database = openDatabase(":memory:");
  const certificateFile = file("later.pem");
  const server = LocalAddressStartup.open(
    {
      localAddress: {
        hostname: "127.0.0.1",
        port: 0,
        certificateFile,
        keyFile: file("key.pem"),
      },
    },
    database,
    { handle: async () => undefined },
    20,
  );
  expect(server?.url()).toBeUndefined();
  await Bun.write(certificateFile, Bun.file(file("certificate.pem")));
  for (let tries = 0; tries < 100 && !server?.url(); tries += 1)
    await Bun.sleep(20);
  expect(server?.url()).toBeDefined();
  server?.stop();
});

test("a failure answers without the server's source", async () => {
  const database = openDatabase(":memory:");
  const server = LocalAddressStartup.open(
    {
      localAddress: {
        hostname: "127.0.0.1",
        port: 0,
        certificateFile: file("certificate.pem"),
        keyFile: file("key.pem"),
      },
    },
    database,
    { handle: async () => undefined },
  );
  database.$client.close();
  const answer = await fetch(new URL("/mcp", server?.url()), {
    method: "POST",
    headers: { authorization: "Bearer atlas_x" },
    tls: { rejectUnauthorized: false },
  });
  expect(answer.status).toBe(500);
  expect(await answer.json()).toEqual({ error: "the server failed" });
  server?.stop();
});
