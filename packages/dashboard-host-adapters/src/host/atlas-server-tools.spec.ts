import { expect, test } from "bun:test";
import { ToolAnswers, ToolList } from "@atlas/dashboard-host";

import { AtlasServerTools, type SendRequest } from "./atlas-server-tools";

function setUp(send: SendRequest, address = "https://atlas.example/console") {
  const asked: string[] = [];
  const ranHere: string[] = [];
  const tools = AtlasServerTools.create(
    address,
    {
      list: ToolList.all(),
      call: async (name) => {
        ranHere.push(name);
        return ToolAnswers.ok("here");
      },
    },
    (url, init) => {
      asked.push(`${init.method} ${url} ${init.body}`);
      return send(url, init);
    },
  );
  return { tools, asked, ranHere };
}

test("a call goes to the server, and its answer comes back as it was sent", async () => {
  const answer = ToolAnswers.ok({ items: [] }, "no items");
  const { tools, asked, ranHere } = setUp(async () => Response.json(answer));
  expect(await tools.call("worklist", { day: "today" })).toEqual(answer);
  expect(asked).toEqual([
    'POST https://atlas.example/api/host/dashboard/worklist {"day":"today"}',
  ]);
  expect(ranHere).toEqual([]);
  expect(tools.list).toEqual(ToolList.all());
});

test("the finance pack, the event feed and unknown names stay on this machine", async () => {
  const { tools, asked, ranHere } = setUp(async () => Response.json({}));
  const names = ["admin_pack", "atlas_events", "no_such/../tool"];
  for (const name of names) await tools.call(name, {});
  expect(ranHere).toEqual(names);
  expect(asked).toEqual([]);
});

test("a refusal or no answer is a failure in words, and nothing runs here instead", async () => {
  const cases: [SendRequest, string][] = [
    [
      async () => Response.json({ error: "not for you" }, { status: 403 }),
      "not for you",
    ],
    [async () => Response.json({ other: 1 }), "cannot read"],
    [async () => new Response("<html>", { status: 502 }), "does not answer"],
    [() => Promise.reject(new Error("no route")), "does not answer"],
  ];
  for (const [send, words] of cases) {
    const { tools, ranHere } = setUp(send);
    const answer = await tools.call("task_done", {});
    expect(answer.isError).toBe(true);
    expect(answer.content[0]?.text).toContain(words);
    expect(ranHere).toEqual([]);
  }
});

test("a change whose answer was lost says that it may have been made", async () => {
  const lost: SendRequest[] = [
    () => Promise.reject(new DOMException("late", "TimeoutError")),
    async () => new Response("<html>", { status: 502 }),
    async () =>
      Response.json(
        { error: "no answer", code: "server_unavailable" },
        { status: 503 },
      ),
  ];
  for (const send of lost) {
    const { tools } = setUp(send);
    const done = await tools.call("task_done", {});
    expect(done.content[0]?.text).toContain("may have been done");
    const sent = await tools.call("herdr_send", { address: "mini/t1" });
    expect(sent.isError).toBe(false);
    expect(sent.structuredContent).toMatchObject({
      address: "mini/t1",
      sent: null,
      unsure: true,
    });
    const read = await tools.call("worklist", {});
    expect(read.content[0]?.text).not.toContain("may have been done");
  }
});

test("a change that never left is a plain failure", async () => {
  const refused = Object.assign(new Error("no"), { code: "ConnectionRefused" });
  const { tools } = setUp(() => Promise.reject(refused));
  const answer = await tools.call("herdr_send", { address: "mini/t1" });
  expect(answer.isError).toBe(true);
  expect(answer.content[0]?.text).toStartWith("The Atlas server does not");
});

test("plain http is refused, except on this machine", () => {
  const send = async () => Response.json({});
  expect(() => setUp(send, "http://atlas.example")).toThrow("https");
  expect(() => setUp(send, "http://127.0.0.1:7400")).not.toThrow();
});
