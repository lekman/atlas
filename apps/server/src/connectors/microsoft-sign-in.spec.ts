import { expect, test } from "bun:test";

import { MicrosoftSignIn } from "./microsoft-sign-in";
import { credential, inventedMicrosoft } from "./tests/microsoft";
import type { Send } from "./types";

const pending = { error: "authorization_pending" };
const going = new AbortController().signal;

test("it waits at Microsoft's pace until the person has typed the code", async () => {
  const { send } = inventedMicrosoft([pending, { error: "slow_down" }]);
  const waits: number[] = [];
  const started = await MicrosoftSignIn.begin(credential, send, async (ms) => {
    waits.push(ms);
  });
  expect(started.code).toBe("HALC7YON");
  expect(started.url).toBe("https://login.example/device");
  expect(await started.finish(going)).toEqual({
    ...credential,
    refreshToken: "refresh 1",
  });
  expect(waits).toEqual([5000, 5000, 10_000]);
});

test("a code that runs out, a refusal and giving up each end it", async () => {
  const finish = async (answers: object[], signal = going) => {
    const { send } = inventedMicrosoft(answers);
    const now = async () => undefined;
    return (await MicrosoftSignIn.begin(credential, send, now)).finish(signal);
  };
  await expect(finish([pending, pending, pending, pending])).rejects.toThrow(
    "ran out",
  );
  await expect(finish([{ error: "expired_token" }])).rejects.toThrow("ran out");
  await expect(finish([{ error: "access_denied" }])).rejects.toThrow(
    "not complete",
  );
  await expect(finish([], AbortSignal.abort())).rejects.toThrow("ran out");
});

test("a refused renewal points to Settings", async () => {
  const { send } = inventedMicrosoft([{ error: "invalid_grant" }]);
  await expect(MicrosoftSignIn.renew(credential, send)).rejects.toThrow(
    "Connect it again in Settings",
  );
});

test("a moment without Microsoft neither ends the wait nor asks for a new sign-in", async () => {
  const { send } = inventedMicrosoft();
  let trouble = 0;
  const shaky: Send = async (url, init) => {
    if (url.endsWith("/token") && trouble < 2) {
      trouble += 1;
      if (trouble === 1) throw new Error("no route");
      return new Response("<html>", { status: 503 });
    }
    return send(url, init);
  };
  const now = async () => undefined;
  const started = await MicrosoftSignIn.begin(credential, shaky, now);
  expect((await started.finish(going)).refreshToken).toBe("refresh 1");
  trouble = 1;
  await expect(MicrosoftSignIn.renew(credential, shaky)).rejects.toMatchObject({
    code: "server_unavailable",
  });
});
