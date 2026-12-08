import { describe, expect, test } from "bun:test";

import { readMachineConfiguration } from "./configuration-machine";

describe("the machine's commands and files", () => {
  test("reads the dashboard command and the sidebar file, both off by default", () => {
    expect(readMachineConfiguration({})).toEqual({});
    const configured = readMachineConfiguration({
      ATLAS_DASHBOARD_MCP_COMMAND:
        ' /usr/bin/python3 "/srv/dash board/server.py" ',
      ATLAS_SIDEBAR_FILE: "/srv/sidebar/index.html",
    });
    expect(configured.dashboardCommand).toBe(
      '/usr/bin/python3 "/srv/dash board/server.py"',
    );
    expect(configured.sidebarFile).toBe("/srv/sidebar/index.html");
  });

  test("finds the console beside the sidebar's build unless told otherwise", () => {
    expect(
      readMachineConfiguration({
        ATLAS_SIDEBAR_FILE: "/srv/sidebar/dist/index.html",
      }).consoleFile,
    ).toBe("/srv/sidebar/dist-console/console.html");
    expect(
      readMachineConfiguration({
        ATLAS_SIDEBAR_FILE: "/srv/sidebar/dist/index.html",
        ATLAS_CONSOLE_FILE: "/elsewhere/console.html",
      }).consoleFile,
    ).toBe("/elsewhere/console.html");
  });

  test("reads the roster and its machines file, trimmed, and skips blank ones", () => {
    expect(
      readMachineConfiguration({
        ATLAS_ROSTER: " /srv/commander.json ",
        ATLAS_ROSTER_MACHINES: "/srv/machines.json",
      }),
    ).toEqual({
      rosterFile: "/srv/commander.json",
      rosterMachinesFile: "/srv/machines.json",
    });
    expect(
      readMachineConfiguration({
        ATLAS_ROSTER: "  ",
        ATLAS_ROSTER_MACHINES: "",
      }),
    ).toEqual({});
  });
});
