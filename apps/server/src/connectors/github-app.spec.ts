import { expect, test } from "bun:test";

import { ConnectorService } from "./connector-service";
import { GithubApp } from "./github-app";
import { inventedGithub, pem } from "./tests/github";
import { MemoryStore } from "./tests/memory-store";

const credential = { login: "robin", clientId: "Iv1.example", privateKey: pem };
const app = () => new GithubApp("github", "GitHub");

test("signing in says where the app is installed, and needs it installed somewhere", async () => {
  const { send } = inventedGithub(["halcyon-labs", "kestrel"]);
  expect(await app().check(credential, send)).toBe(
    "the app installed on halcyon-labs, kestrel",
  );
  const nowhere = inventedGithub([]).send;
  expect(app().check(credential, nowhere)).rejects.toThrow("not installed");
});

test("open issues come in the connector's shape, read with the owner's token", async () => {
  const { asked, send } = inventedGithub(["kestrel"]);
  const args = { owner: "kestrel", repo: "yard" };
  expect(await app().call("list_issues", args, credential, send)).toEqual({
    issues: [
      {
        number: 7,
        title: "Ship it",
        updated_at: "2026-12-17T11:00:00Z",
        labels: ["bug"],
        assignees: ["robin"],
      },
    ],
    pageInfo: { hasNextPage: true },
    totalCount: 2,
  });
  expect(asked.at(-1)?.authorization).toBe("Bearer token 1");
  expect(app().call("list_issues", {}, credential, send)).rejects.toThrow(
    "not set",
  );
  expect(await app().call("merge", {}, credential, send)).toBeUndefined();
});

test("of two accounts, the one installed on the owner answers", async () => {
  const first = inventedGithub(["halcyon-labs"]);
  const second = inventedGithub(["kestrel"]);
  const store = new MemoryStore();
  store.saved.set("github", { ...credential, clientId: "first" });
  store.saved.set("github-second", {
    ...credential,
    clientId: "second",
    login: "robin-two",
  });
  // The proof names the app, so it shows which invented GitHub to ask; a token goes to the last one asked.
  let last = first;
  const service = new ConnectorService(
    [app(), new GithubApp("github-second", "GitHub, second account")],
    store,
    (url, init) => {
      const proof = new Headers(init.headers).get("authorization") ?? "";
      const body = Buffer.from(proof.split(".")[1] ?? "", "base64url");
      if (body.includes("first")) last = first;
      if (body.includes("second")) last = second;
      return last.send(url, init);
    },
  );
  const me = (owner: string) => service.call("GitHub", "get_me", { owner });
  expect(await me("Halcyon-Labs")).toEqual({ login: "robin" });
  expect(await me("kestrel")).toEqual({ login: "robin-two" });
  expect(me("elsewhere")).rejects.toThrow("No GitHub sign-in");
});

test("one account that stopped working does not stop the other", async () => {
  const store = new MemoryStore();
  store.saved.set("github", { ...credential, privateKey: "broken" });
  store.saved.set("github-second", credential);
  const service = new ConnectorService(
    [app(), new GithubApp("github-second", "GitHub, second account")],
    store,
    inventedGithub(["kestrel"]).send,
  );
  const me = (owner: string) => service.call("GitHub", "get_me", { owner });
  expect(await me("kestrel")).toEqual({ login: "robin" });
  expect(me("elsewhere")).rejects.toThrow("not a whole .pem file");
});

test("an account that reaches the owner but cannot read it leaves the question to the other", async () => {
  const store = new MemoryStore();
  store.saved.set("github", { ...credential, clientId: "first" });
  store.saved.set("github-second", { ...credential, clientId: "second" });
  const { send } = inventedGithub(["kestrel"]);
  let refused = 0;
  const service = new ConnectorService(
    [app(), new GithubApp("github-second", "GitHub, second account")],
    store,
    (url, init) => {
      // The first account's installation is suspended: listed, but given no token.
      if (url.endsWith("/access_tokens") && refused === 0) {
        refused += 1;
        return Promise.resolve(new Response("", { status: 403 }));
      }
      return send(url, init);
    },
  );
  const args = { owner: "kestrel", repo: "yard" };
  expect(await service.call("GitHub", "list_issues", args)).toMatchObject({
    totalCount: 2,
  });
  expect(refused).toBe(1);
});
