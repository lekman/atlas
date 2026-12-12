import { describe, expect, it } from "bun:test";
import { HerdrAskReader } from "./herdr-asks";

const herdrAsks = HerdrAskReader.read;
const lastParagraph = HerdrAskReader.lastParagraph;

describe("herdrAsks", () => {
  it("finds a Do list under a bold heading", () => {
    const text =
      "Merged #12 and deployed.\n\n**Do**\n1. Approve lekman/tools#4.\n2. Restart the app.\n\nNothing else is open.";
    expect(herdrAsks(text)).toEqual({
      kind: "do",
      title: "To do",
      items: ["Approve lekman/tools#4.", "Restart the app."],
    });
  });

  it("keeps reading a list across a blank line between its items", () => {
    const text =
      "**To do**\n1. Approve the queue.\n\n2. Restart it.\n\nNothing else is open.";
    expect(herdrAsks(text)?.items).toEqual([
      "Approve the queue.",
      "Restart it.",
    ]);
  });

  it("reads an inline Do list", () => {
    expect(herdrAsks("Done.\n\nDo: 1. merge it, 2. deploy it")?.items).toEqual([
      "merge it",
      "deploy it",
    ]);
  });

  it("takes a Decide table's rows, not its header", () => {
    const text =
      "**Decide**\n\n| Decide | Options |\n| --- | --- |\n| Which queue first | Depot · Yard |";
    expect(herdrAsks(text)).toEqual({
      kind: "decide",
      title: "Decide",
      items: ["Which queue first: Depot · Yard"],
    });
  });

  it("joins Do and Decide", () => {
    const text =
      "**Do**\n1. Merge it.\n\n**Decide**\n| Decide | Options |\n| --- | --- |\n| Ship now | Yes · No |";
    expect(herdrAsks(text)).toMatchObject({
      kind: "do",
      title: "To do and decide",
      items: ["Merge it.", "Ship now: Yes · No"],
    });
  });

  it("asks nothing without a To do or Decide heading", () => {
    expect(herdrAsks("All green.\n\nShall I merge it?")).toBeNull();
    expect(
      herdrAsks("Built it.\n\nThe deploy needs your approval before it runs."),
    ).toBeNull();
    expect(herdrAsks("Merged and deployed.")).toBeNull();
  });

  it("reads a To do heading, and asks nothing after the older Nothing for you", () => {
    expect(herdrAsks("Merged.\n\n**To do**\n1. Approve #4.")?.items).toEqual([
      "Approve #4.",
    ]);
    expect(
      herdrAsks("**To do**\n1. Approve #4.\n\nNothing for you."),
    ).toBeNull();
  });

  it("stops a section at a line that is not an item", () => {
    expect(
      herdrAsks("**Do**\nNone.\n\n**Completed**\n- Deployed the release."),
    ).toBeNull();
  });

  it("asks nothing of a plain report", () => {
    expect(
      herdrAsks("Moved the task to Monday. Do this again next week."),
    ).toBeNull();
    expect(herdrAsks("")).toBeNull();
  });
});

describe("lastParagraph", () => {
  it("joins the last paragraph's lines, without its marks", () => {
    expect(
      lastParagraph("Merged.\n \n**Deployed** it\nand checked it.\n"),
    ).toBe("Deployed it and checked it.");
    expect(lastParagraph("Merged.\r\n\r\n**Deployed** it\r\n")).toBe(
      "Deployed it",
    );
    expect(lastParagraph(null)).toBe("");
  });
});
