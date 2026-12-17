import { expect, test } from "bun:test";

import type { Send } from "./types";
import { Upstream } from "./upstream";

const ask = (send: Send) =>
  Upstream.json("Tracker", send, "https://tracker.example", {});
const failure = (send: Send) => ask(send).catch((error: unknown) => error);

test("an answer is read as JSON, and a redirect is never followed", async () => {
  let sent: RequestInit = {};
  const answer = await ask(async (_, init) => {
    sent = init;
    return Response.json({ ok: 1 });
  });
  expect(answer).toEqual({ ok: 1 });
  expect(sent.redirect).toBe("error");
});

test("a refused sign-in points to Settings", async () => {
  for (const status of [401, 403])
    expect(
      await failure(async () => new Response("", { status })),
    ).toMatchObject({ code: "connect_in_settings" });
});

test("a failure never repeats what the service sent", async () => {
  const answers = [
    new Response("secret words", { status: 500 }),
    new Response("secret words"),
  ];
  for (const answer of answers) {
    const error = await failure(async () => answer);
    expect(error).toMatchObject({ code: "tool_error" });
    expect(String(error)).not.toContain("secret");
  }
  const silent = await failure(() => Promise.reject(new Error("secret")));
  expect(silent).toMatchObject({
    code: "server_unavailable",
    message: "Tracker did not answer",
  });
});

test("a refused form still gives the reason the service wrote", async () => {
  const send: Send = async (_, { body }) =>
    Response.json({ sent: String(body) }, { status: 400 });
  expect(
    await Upstream.form("Tracker", send, "https://tracker.example", { a: "b" }),
  ).toEqual({ ok: false, body: { sent: "a=b" } });
});

test("a form sent while the service has trouble is no refusal", async () => {
  for (const status of [429, 503])
    await expect(
      Upstream.form(
        "Tracker",
        async () => new Response("<html>", { status }),
        "https://tracker.example",
        {},
      ),
    ).rejects.toMatchObject({ code: "server_unavailable" });
});
