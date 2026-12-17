import { expect, test } from "bun:test";

import { Monday } from "./monday";

const monday = new Monday();
const credential = { token: "the token" };

test("the token signs in, and the account is named", async () => {
  let sent: RequestInit = {};
  const account = await monday.check(credential, async (_, init) => {
    sent = init;
    return Response.json({ data: { me: { name: "Robin" } } });
  });
  expect(account).toBe("Robin");
  expect(new Headers(sent.headers).get("authorization")).toBe("the token");
});

test("a failed query, which Monday sends with status 200, is a failure in our words", async () => {
  const send = async () => Response.json({ errors: [{ message: "secret" }] });
  const tries = [
    monday.check(credential, send),
    monday.call("get_board_items_page", { boardId: 1 }, credential, send),
  ];
  for (const { reason } of (await Promise.allSettled(
    tries,
  )) as PromiseRejectedResult[])
    expect(String(reason)).toContain("could not answer");
});

test("an answer with part of the data missing is a failure", () => {
  const send = async () =>
    Response.json({ data: { boards: [] }, errors: [{ message: "secret" }] });
  expect(
    monday.call("get_board_items_page", { boardId: 1 }, credential, send),
  ).rejects.toThrow("could not answer");
});

test("a board's items are read; a call without a board fails, and another tool is not known", async () => {
  const send = async () => Response.json({ data: { boards: [] } });
  const call = (tool: string, args: Record<string, unknown>) =>
    monday.call(tool, args, credential, send);
  expect(await call("get_board_items_page", { boardId: 1 })).toEqual({
    items: [],
    pagination: { has_more: false },
  });
  expect(call("get_board_items_page", {})).rejects.toThrow("not set");
  expect(await call("delete_board", {})).toBeUndefined();
});
