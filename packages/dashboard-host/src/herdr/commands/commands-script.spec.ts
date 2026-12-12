import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { COMMANDS_SCRIPT } from "./commands-script";
import { SlashCommands } from "./slash-commands";
import type { SlashCommand } from "./types";

const SESSION = "0a1b2c3d-0000-4000-8000-000000000002";

const write = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

/** Python's json.dumps(x, indent=2), which escapes nothing here but the quote. */
const indented = (value: unknown): string => JSON.stringify(value, null, 2);

const byName = (commands: SlashCommand[]): Record<string, SlashCommand> =>
  Object.fromEntries(commands.map((c) => [c.name, c]));

// Runs the script that lists commands against a made-up home folder and project.
describe("CommandsScript", () => {
  let home = "";

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), "commands-script-"));
    const account = join(home, ".claude");
    const project = join(home, "work", "depot");
    write(
      join(account, "sessions", "77.json"),
      JSON.stringify({ pid: 77, sessionId: SESSION, cwd: project }),
    );
    write(
      join(account, "commands", "deploy.md"),
      "---\ndescription: Deploy the depot\n---\nSECRET BODY\n",
    );
    write(
      join(account, "skills", "notes", "SKILL.md"),
      "---\nname: notes\ndescription: >\n  Write meeting notes\n---\nBODY\n",
    );
    write(
      join(project, ".claude", "commands", "check.md"),
      "No front matter at all\n",
    );
    const plugin = join(account, "plugins", "cache", "kit", "git", "1.0.0");
    write(
      join(plugin, "skills", "commit", "SKILL.md"),
      '---\nname: commit\ndescription: "Commit the changes"\n---\nBODY\n',
    );
    const off = join(account, "plugins", "cache", "kit", "off", "1.0.0");
    write(
      join(off, "skills", "hidden", "SKILL.md"),
      "---\nname: hidden\n---\n",
    );
    write(
      join(account, "plugins", "installed_plugins.json"),
      indented({
        plugins: {
          "git@kit": [{ installPath: plugin }],
          "off@kit": [{ installPath: off }],
        },
      }),
    );
    write(
      join(account, "settings.json"),
      indented({ enabledPlugins: { "git@kit": true, "off@kit": false } }),
    );
  });

  afterEach(() => rmSync(home, { recursive: true, force: true }));

  const runScript = async (): Promise<string> => {
    const run = Bun.spawn(["/bin/sh", "-c", COMMANDS_SCRIPT, "sh", "77"], {
      env: { HOME: home, PATH: "/usr/bin:/bin" },
      stdout: "pipe",
      stderr: "pipe",
    });
    const out = await new Response(run.stdout).text();
    await run.exited;
    return out;
  };

  test("lists user, project and enabled plugin commands", async () => {
    const found = byName(SlashCommands.parse(await runScript()));
    expect(found["/deploy"]).toEqual({
      name: "/deploy",
      description: "Deploy the depot",
      source: "user",
    });
    expect(found["/notes"]?.description).toBe("Write meeting notes");
    expect(found["/check"]?.source).toBe("project");
    expect(found["/git:commit"]).toEqual({
      name: "/git:commit",
      description: "Commit the changes",
      source: "plugin",
    });
    expect(found).not.toHaveProperty("/off:hidden");
    expect(found["/clear"]?.source).toBe("built-in");
  });

  test("reads compact plugin records as indented ones", async () => {
    const fromIndented = SlashCommands.parse(await runScript());
    const path = join(home, ".claude", "plugins", "installed_plugins.json");
    const records = JSON.parse(readFileSync(path, "utf8"));
    write(path, JSON.stringify(records));
    expect(SlashCommands.parse(await runScript())).toEqual(fromIndented);
    expect(fromIndented.map((c) => c.name)).not.toContain("/git:hidden");
  });

  test("reads an install path with brackets, braces and quotes", async () => {
    const account = join(home, ".claude");
    const odd = join(
      account,
      "plugins",
      "cache",
      "kit[beta]",
      "tools{2},x",
      'say "hi"',
      "1.0.0",
    );
    write(
      join(odd, "commands", "lint.md"),
      "---\ndescription: Lint the depot\n---\n",
    );
    const path = join(account, "plugins", "installed_plugins.json");
    const records = JSON.parse(readFileSync(path, "utf8"));
    records.plugins["tools@kit"] = [
      { scope: "user", installPath: odd, version: "1.0.0" },
    ];
    write(
      join(account, "settings.json"),
      indented({ enabledPlugins: { "git@kit": true, "tools@kit": true } }),
    );
    // Python's json.dumps with indent=2 and separators ", " and ": ", which
    // leaves a space after each comma at a line's end, then compact.
    for (const text of [
      indented(records).replaceAll(",\n", ", \n"),
      JSON.stringify(records),
    ]) {
      write(path, text);
      const found = byName(SlashCommands.parse(await runScript()));
      expect(found["/tools:lint"]?.description).toBe("Lint the depot");
      expect(found).toHaveProperty("/git:commit");
    }
  });

  test("reads out nothing but names and descriptions", async () => {
    const out = await runScript();
    expect(out).not.toContain("SECRET");
    expect(out).not.toContain("BODY");
    expect(out).not.toContain("No front matter");
  });
});
