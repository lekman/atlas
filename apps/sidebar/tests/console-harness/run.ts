#!/usr/bin/env bun
/**
 * The console harness. Builds nothing: loads `dist-console/console.html`
 * in Chromium the way the VS Code view and the artifact do, wrapped in the
 * content security policy with the stand-in `window.claude` (see
 * scripts/harness-runtime.ts). Fails on any console or page error, any
 * network request, and when the build is more than one file. At each of
 * the four sizes it walks the console section by section, each in a file
 * of its own here; then it checks the console without a host.
 *
 * Run with `bun run check:console`. With SHOTS=<folder> it also saves a
 * screenshot at each size.
 */
import { chromium } from "playwright";

import { wrapPage } from "../../scripts/harness-runtime";
import { checkAgentDetail } from "./agent-detail";
import { checkAgents } from "./agents";
import { checkBeam } from "./beam";
import { CLAIMED, readBuild } from "./build";
import { checkHerdr } from "./herdr";
import { checkHerdrBeam } from "./herdr-beam";
import { checkMenuLogShields } from "./menu-log-shields";
import { checkMissions, type Layout } from "./missions";
import { checkMissionsPanes } from "./missions-panes";
import { checkTaskStatus } from "./task-status";
import { checkTriage } from "./triage";
import { checkWithoutHost } from "./without-host";

const { source, problems } = readBuild();

const sizes: ReadonlyArray<{
  name: string;
  width: number;
  height: number;
  layout: Layout;
}> = [
  { name: "sidebar", width: 380, height: 820, layout: "single" },
  { name: "phone closed", width: 466, height: 678, layout: "single" },
  { name: "phone open", width: 890, height: 626, layout: "split" },
  { name: "laptop", width: 1440, height: 900, layout: "wide" },
];

const browser = await chromium.launch();
try {
  for (const size of sizes) {
    const tab = await browser.newPage({
      viewport: { width: size.width, height: size.height },
      timezoneId: "Europe/London",
    });
    await tab.route("**/*", (route) => route.abort());
    const errors: string[] = [];
    tab.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    tab.on("pageerror", (e) => errors.push(e.message));
    await tab.setContent(wrapPage(source, CLAIMED), { waitUntil: "load" });
    const check = { tab, at: `${size.name} (${size.width}px)`, problems };
    await checkMissions(check, size);
    await checkTaskStatus(check);
    await checkMissionsPanes(check);
    await checkBeam(check);
    await checkTriage(check, size.width);
    await checkAgents(check);
    await checkHerdr(check);
    await checkHerdrBeam(check, size.width);
    await checkAgentDetail(check, size.width);
    await checkMenuLogShields(check, size.width);
    if (errors.length) problems.push(`${check.at}: ${errors.join(" | ")}`);
    await tab.close();
  }
  await checkWithoutHost(browser, source, problems);
} finally {
  await browser.close();
}

if (problems.length) {
  console.error(`✗ console harness:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `✓ one file, ${Math.round(source.length / 1024)} KB; sidebar, folding phone closed and open, and laptop render with no errors; Status to Done, Grade, Move, Plan on Missions' Tickets pane, a Triage round trip, a Beam answer, an Agents nudge, Herdr terminals with a blocked one's question and its choices on Plan, an agent's context line and messages, the Log (and without one), the task detail with its page and pull request, Shields and an offline move work`,
);
