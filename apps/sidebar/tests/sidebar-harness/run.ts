#!/usr/bin/env bun
/**
 * The sidebar harness. Loads the built sidebar, `dist/index.html`, in
 * Chromium the way the VS Code view does: wrapped in its content security
 * policy, with a nonce on every script and a stand-in `window.claude` that
 * runs first (see scripts/harness-runtime.ts). Fails on any console error
 * or page error, at phone and desktop widths, and when the build is more
 * than one file or links or loads anything. At each width it walks the
 * sidebar section by section, each in a file of its own here; then it
 * checks VS Code's host at each width.
 *
 * Run with `bun run check`, which builds with the example config first;
 * the story tests' Chromium is the one used.
 */
import { chromium } from "playwright";

import { wrapPage } from "../../scripts/harness-runtime";
import { checkAsks } from "./asks";
import { checkBoards } from "./boards";
import { readBuild } from "./build";
import { checkDetails } from "./details";
import { checkHostDetails } from "./host-details";
import { checkHostEditor } from "./host-editor";
import { checkHostMissing } from "./host-missing";
import { checkMonday } from "./monday";
import { openTab } from "./open";
import { checkRender } from "./render";
import { checkSettings } from "./settings";
import { checkWrites } from "./writes";

const { source, problems } = readBuild();
const widths = [390, 1280];

const browser = await chromium.launch();
try {
  for (const width of widths) {
    const { tab, errors } = await openTab(browser, wrapPage(source), width);
    const check = { tab, at: `${width}px`, problems };
    await checkRender(check);
    await checkSettings(check);
    await checkAsks(check);
    await checkDetails(check);
    await checkBoards(check);
    await checkWrites(check);
    await checkMonday(check);
    for (const e of errors) problems.push(`${width}px: ${e}`);
    await tab.close();
  }
  for (const width of widths) {
    const open = (before: string) =>
      openTab(browser, wrapPage(source, before), width);
    await checkHostEditor(open, width, problems);
    await checkHostDetails(open, width, problems);
    await checkHostMissing(open, width, problems);
  }
} finally {
  await browser.close();
}

if (problems.length) {
  for (const p of problems) console.error(`✗ ${p}`);
  process.exit(1);
}
console.log(
  `✓ one file, ${Math.round(source.length / 1024)} KB, renders at 390 and 1280 px with no errors; every panel works end to end`,
);
