import { expect, test } from "bun:test";

import { PendingSignIns } from "./pending-sign-ins";
import { ConnectorFailure, type Credential } from "./types";

const confirm = { code: "HALC7YON", url: "https://login.example/device" };

function setUp() {
  const pending = new PendingSignIns();
  const person = Promise.withResolvers<Credential>();
  const accepted: Credential[] = [];
  const start = () =>
    pending.start(
      "office",
      async () => ({ ...confirm, finish: () => person.promise }),
      async (credential) => void accepted.push(credential),
    );
  return { pending, person, accepted, start };
}

test("the code shows until the person is done, then the sign-in is handed over", async () => {
  const { pending, person, accepted, start } = setUp();
  expect(await start()).toEqual(confirm);
  expect(pending.state("office")).toEqual({ confirm });
  person.resolve({ refreshToken: "a" });
  await Bun.sleep(0);
  expect(accepted).toEqual([{ refreshToken: "a" }]);
  expect(pending.state("office")).toEqual({});
});

test("a failure is kept in words of our own", async () => {
  const failures: [Error, string][] = [
    [
      new ConnectorFailure("tool_error", "the code ran out"),
      "the code ran out",
    ],
    [new Error("secret"), "the server could not save the sign-in"],
  ];
  for (const [error, failure] of failures) {
    const { pending, person, start } = setUp();
    await start();
    person.reject(error);
    await Bun.sleep(0);
    expect(pending.state("office")).toEqual({ failure });
  }
});

test("a sign-in given up is not handed over when it finishes after all", async () => {
  const { pending, person, accepted, start } = setUp();
  await start();
  pending.stop("office");
  person.resolve({ refreshToken: "late" });
  await Bun.sleep(0);
  expect(accepted).toEqual([]);
  expect(pending.state("office")).toEqual({});
});

test("giving up while the service is still asked for a code starts nothing", async () => {
  const pending = new PendingSignIns();
  const asked = Promise.withResolvers<void>();
  let waited = false;
  const begin = async () => {
    await asked.promise;
    return {
      ...confirm,
      finish: () => {
        waited = true;
        return new Promise<never>(() => undefined);
      },
    };
  };
  const first = pending.start("office", begin, async () => undefined);
  pending.stop("office");
  asked.resolve();
  await expect(first).rejects.toThrow("given up");
  expect(waited).toBe(false);
  expect(pending.state("office")).toEqual({});
});
