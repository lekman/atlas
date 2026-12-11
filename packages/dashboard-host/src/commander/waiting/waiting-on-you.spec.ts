import { describe, expect, test } from "bun:test";
import { CommanderRequests } from "../commander-requests";
import { FakePorts } from "../tests/commander-fakes";
import { WaitingOnYou } from "./waiting-on-you";

const waiting = (fakes: FakePorts) => {
  const ports = fakes.ports();
  return new WaitingOnYou(ports, new CommanderRequests(ports));
};

describe("WaitingOnYou", () => {
  test("gathers the asks from every source, oldest first", async () => {
    const fakes = new FakePorts();
    fakes.tasks.settings = {
      url: "https://tasks.example.test",
      clients: { "halcyon-labs": "halcyon" },
    };
    fakes.tasks.answer = (tool) =>
      tool === "task_search"
        ? { items: [{ id: "t-1" }] }
        : {
            title: "Helpdesk",
            blockedOn: {
              waitingFor: "Tobias: which support system?",
              since: "2026-12-09",
            },
          };
    fakes.commander.answer = ({ path }) =>
      path === "/questions"
        ? [
            {
              id: "c-1",
              question: "Restart the relay?",
              askedAt: "2026-12-11T08:00:00Z",
            },
          ]
        : [
            {
              id: "dash-asked-0000",
              state: "asked",
              summary: "Pick a depot",
              updatedAt: "2026-12-10T08:00:00Z",
            },
          ];
    fakes.atlas.questions = [
      {
        id: "q-1",
        clientId: "halcyon-labs",
        askedAt: "2026-12-08T08:00:00Z",
        questions: [{ question: "Approve?" }],
      },
    ];
    const got = await waiting(fakes).list();
    expect(got.errors).toEqual([]);
    expect(
      (got.items as { kind: string; since: string }[]).map((item) => [
        item.kind,
        item.since,
      ]),
    ).toEqual([
      ["atlas", "2026-12-08T08:00:00Z"],
      ["task", "2026-12-09"],
      ["commander", "2026-12-10"],
      ["question", "2026-12-11"],
    ]);
    expect(fakes.commander.sent.map((sent) => sent.path)).toEqual([
      "/requests",
      "/requests",
      "/questions",
    ]);
  });

  test("names each source that failed, and still shows the rest", async () => {
    const fakes = new FakePorts();
    fakes.tasks.answer = () => {
      throw new Error("the tasks server answered HTTP 502");
    };
    fakes.commander.answer = () => {
      throw new Error(
        "Commander didn't answer; is the Mac mini awake and on the tailnet?",
      );
    };
    fakes.atlas.questions = new Error(`HTTP Error 503: ${"x".repeat(200)}`);
    const got = await waiting(fakes).list();
    expect(got.items).toEqual([]);
    expect(got.errors).toEqual([
      "answers: Commander didn't answer; is the Mac mini awake and on the tailnet?",
      "halcyon-labs: the tasks server answered HTTP 502",
      "kestrel-freight: the tasks server answered HTTP 502",
      "commander: Commander didn't answer; is the Mac mini awake and on the tailnet?",
      "questions: Commander didn't answer; is the Mac mini awake and on the tailnet?",
      `atlas: HTTP Error 503: ${"x".repeat(104)}`,
    ]);
  });

  test("reads no task database when tasks.json is missing", async () => {
    const fakes = new FakePorts();
    fakes.tasks.settings = null;
    const got = await waiting(fakes).list();
    expect(fakes.tasks.calls).toEqual([]);
    expect(got).toEqual({ items: [], errors: [] });
  });
});
