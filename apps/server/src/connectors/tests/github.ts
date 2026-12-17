import { generateKeyPairSync } from "node:crypto";

import type { Send } from "../types";

const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
/** A throwaway key made for this run, as GitHub's .pem files hold one. */
export const pem = keys.privateKey
  .export({ type: "pkcs1", format: "pem" })
  .toString();
export const { publicKey } = keys;

/** An invented GitHub with one app, installed on these owners. It notes each path asked and its sign-in. */
export function inventedGithub(owners: string[]) {
  const asked: { path: string; authorization: string }[] = [];
  const send: Send = async (url, init) => {
    const { pathname, search } = new URL(url);
    const authorization = new Headers(init.headers).get("authorization") ?? "";
    asked.push({ path: pathname + search, authorization });
    if (pathname === "/app/installations")
      return Response.json(
        owners.map((login, at) => ({ id: at + 1, account: { login } })),
      );
    if (pathname.endsWith("/access_tokens"))
      return Response.json({
        token: `token ${pathname.split("/")[3]}`,
        expires_at: "2026-12-17T13:00:00Z",
      });
    const issue = {
      number: 7,
      title: "Ship it",
      updated_at: "2026-12-17T11:00:00Z",
      labels: [{ name: "bug" }],
      assignees: [{ login: "robin" }],
      body: "left out",
    };
    return Response.json({ total_count: 2, items: [issue] });
  };
  return { asked, send };
}
