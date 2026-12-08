import { describe, expect, mock, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";
import { defaultSoundSettings } from "@atlas/worlds";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ShellHooks } from "./shell-hooks";

/** Renders a component once on the server, where effects do not run. */
function render(body: () => void) {
  function Probe() {
    body();
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
}

describe("ShellHooks", () => {
  test("a media query does not match where there is no window", () => {
    let matches: boolean | undefined;
    render(() => {
      matches = ShellHooks.useMediaQuery("(max-width: 760px)");
    });
    expect(matches).toBe(false);
  });

  test("the toast starts empty", () => {
    let toast: string | null | undefined;
    render(() => {
      [toast] = ShellHooks.useToast();
    });
    expect(toast).toBeNull();
  });

  test("events, sound and Escape do nothing until the shell is in a browser", () => {
    const onEvent = mock();
    const subscribe = mock(() => () => undefined);
    render(() => {
      ShellHooks.useAmbience(defaultSoundSettings);
      ShellHooks.useEvents({ log: [], fire: mock() }, subscribe, onEvent);
      ShellHooks.useEscape({
        popover: "key",
        closePopover: mock(),
        mode: "full",
        selected: null,
        detailsOpen: false,
        closeDetails: mock(),
        deselect: mock(),
      });
    });
    expect(subscribe).not.toHaveBeenCalled();
    expect(onEvent).not.toHaveBeenCalled();
  });

  test("every entry after the one last reported counts, oldest first", () => {
    const entry = (id: number) => ({
      id,
      time: new Date(0),
      event: { type: "reset" } as never,
      before: sampleDataset,
    });
    const log = [entry(5), entry(4), entry(3)];
    expect(ShellHooks.unreported(log, 3).map(({ id }) => id)).toEqual([4, 5]);
    expect(ShellHooks.unreported(log, 5)).toEqual([]);
    expect(ShellHooks.unreported([], 0)).toEqual([]);
  });
});
