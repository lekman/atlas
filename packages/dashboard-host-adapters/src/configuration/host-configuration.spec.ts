import { afterAll, describe, expect, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HostConfiguration } from "./host-configuration";

const root = realpathSync(mkdtempSync(join(tmpdir(), "host-configuration-")));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("HostConfiguration", () => {
  test("defaults to the code folder, with the vault as its parent", () => {
    const code = join(root, "Vault", "dashboard-host");
    mkdirSync(code, { recursive: true });
    const configuration = HostConfiguration.fromSettings({
      codeFolder: code,
      home: root,
      configurationFolder: "",
    });
    expect(configuration.folder).toBe(code);
    expect(configuration.vault).toBe(join(root, "Vault"));
    expect(configuration.dashboard).toBe(join(root, "Vault", "Dashboard.md"));
    expect(configuration.file("tasks.json")).toBe(join(code, "tasks.json"));
  });

  test("takes the folders it is given, with ~ from the home folder", () => {
    const configuration = HostConfiguration.fromSettings({
      codeFolder: "/code",
      home: root,
      configurationFolder: "~/settings",
      vault: "~/Notes",
    });
    expect(configuration.folder).toBe(join(root, "settings"));
    expect(configuration.vault).toBe(join(root, "Notes"));
  });

  test("reads clients.json again only when it changes", async () => {
    const folder = join(root, "clients");
    mkdirSync(folder);
    const configuration = new HostConfiguration(folder, root);
    expect(await configuration.clients()).toEqual({
      headings: {},
      names: { other: "Other" },
      githubOrgs: {},
    });
    const path = join(folder, "clients.json");
    writeFileSync(
      path,
      JSON.stringify({ headings: { "Halcyon Labs": "halcyon" } }),
    );
    utimesSync(path, 1000, 1000);
    expect((await configuration.clients()).headings).toEqual({
      "halcyon labs": "halcyon",
    });
    writeFileSync(
      path,
      JSON.stringify({ headings: { "Meridian Bank": "meridian" } }),
    );
    utimesSync(path, 1000, 1000);
    expect((await configuration.clients()).headings).toEqual({
      "halcyon labs": "halcyon",
    });
    utimesSync(path, 2000, 2000);
    expect((await configuration.clients()).headings).toEqual({
      "meridian bank": "meridian",
    });
  });
});
