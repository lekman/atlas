// biome-ignore-all lint/suspicious/noEmptyBlockStatements: baseline in architecture.json
import { expect, test } from "bun:test";

import { Microsoft365 } from "./microsoft-365";
import { credential, inventedMicrosoft } from "./tests/microsoft";
import type { Credential } from "./types";

const week = { afterDateTime: "2026-12-14", beforeDateTime: "2026-12-21" };

test("the calendar is read for the days asked, and the renewed sign-in is saved and used", async () => {
  const { asked, send } = inventedMicrosoft();
  const office = new Microsoft365();
  let saved: Credential = credential;
  const call = () =>
    office.call("outlook_calendar_search", week, saved, send, async (next) => {
      saved = next;
    });
  expect(await call()).toEqual({ value: [{ id: "1", subject: "Stand-up" }] });
  expect(saved.refreshToken).toBe("refresh 1");
  await call();
  // One renewal serves both reads.
  expect(asked.map(({ url }) => url.pathname.split("/").at(-1))).toEqual([
    "token",
    "calendarView",
    "calendarView",
  ]);
  const read = asked.at(-1);
  expect(read?.headers.get("authorization")).toBe("Bearer access 1");
  expect(read?.headers.get("prefer")).toContain("outlook.timezone");
  expect(read?.url.searchParams.get("startDateTime")).toBe(
    new Date("2026-12-14T00:00:00").toISOString(),
  );
});

test("signing in names the calendar's owner", async () => {
  const { send } = inventedMicrosoft();
  expect(await new Microsoft365().check(credential, send)).toBe(
    "robin@halcyon.example",
  );
});

test("other tools are not its own, and days of another form are refused", async () => {
  const { send } = inventedMicrosoft();
  const call = (tool: string, args: object) =>
    new Microsoft365().call(
      tool,
      { ...args },
      credential,
      send,
      async () => {},
    );
  expect(await call("outlook_send_mail", {})).toBeUndefined();
  for (const afterDateTime of ["today", "2026-13-45", "2026-02-30"])
    await expect(
      call("outlook_calendar_search", { ...week, afterDateTime }),
    ).rejects.toThrow("the days are not set");
});
