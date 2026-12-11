import { describe, expect, test } from "bun:test";
import { BUILT_IN_COMMANDS, SlashCommands } from "./slash-commands";

describe("CommandsParse", () => {
  test("skips names that are not plain", () => {
    const found = SlashCommands.parse(
      "user\t../x\t\t\nuser\tok-name\t\tFine\n",
    );
    const names = found.map((c) => c.name);
    expect(names).toContain("/ok-name");
    expect(names).not.toContain("/../x");
  });

  test("built-in commands without a machine", () => {
    expect(SlashCommands.parse("").map((c) => c.name)).toContain("/compact");
  });

  // The rest are not in the Python tests: they pin down parse's own rules.
  test("keeps the first of a name and sorts by name", () => {
    const found = SlashCommands.parse(
      "project\tzeta\t\tLast\nuser\tdeploy\t\tFirst\nproject\tdeploy\t\tSecond\nuser\tclear\t\tMine\n",
    );
    expect(found.find((c) => c.name === "/deploy")).toEqual({
      name: "/deploy",
      description: "First",
      source: "user",
    });
    expect(found.find((c) => c.name === "/clear")?.source).toBe("user");
    const names = found.map((c) => c.name);
    expect(names).toEqual([...names].sort());
    expect(found).toHaveLength(BUILT_IN_COMMANDS.length + 2);
  });

  test("a front matter name renames the command, and a plugin's keeps its plugin", () => {
    const found = SlashCommands.parse(
      "user\tfile\tgiven \tOne\nplugin\tgit:folder\tcommit\tTwo\nplugin\tbare\tother\tThree\nmystery\tx\t\t\nuser\tshort\n",
    );
    const names = found.map((c) => c.name);
    expect(names).toContain("/given");
    expect(names).toContain("/git:commit");
    expect(names).toContain("/bare");
    expect(names).not.toContain("/x");
    expect(names).not.toContain("/short");
  });
});

describe("cleanDescription", () => {
  test("collapses spaces and takes off quotes around the text", () => {
    expect(SlashCommands.cleanDescription('  "Commit   the\nchanges" ')).toBe(
      "Commit the changes",
    );
    expect(SlashCommands.cleanDescription("'one'")).toBe("one");
    expect(SlashCommands.cleanDescription("\"mixed'")).toBe("\"mixed'");
    expect(SlashCommands.cleanDescription('"')).toBe('"');
  });

  test("cuts at 200 characters, counting as Python does", () => {
    const long = "😀".repeat(250);
    const clean = SlashCommands.cleanDescription(long);
    expect(Array.from(clean)).toHaveLength(200);
    expect(clean.endsWith("…")).toBe(true);
  });
});
