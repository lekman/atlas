import { describe, expect, spyOn, test } from "bun:test";

import { ShellSavedView } from "./saved-view";

/** A storage that holds one value, as the browser's would. */
function store(value: string | null) {
  const kept = new Map<string, string>();
  if (value !== null) kept.set(ShellSavedView.key, value);
  return {
    kept,
    get: () => ({
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, text: string) => void kept.set(key, text),
    }),
  };
}

describe("ShellSavedView", () => {
  test("reads the selection, the open details and the view", () => {
    const view = { x: 10, y: -4, scale: 1.5 };
    const { get } = store(
      JSON.stringify({ selected: "send-invoices", detailsOpen: true, view }),
    );
    expect(ShellSavedView.read(get)).toEqual({
      selected: "send-invoices",
      detailsOpen: true,
      view,
    });
  });

  test("drops a long id and a view with no usable scale", () => {
    const { get } = store(
      JSON.stringify({
        selected: "x".repeat(201),
        detailsOpen: "yes",
        view: { x: 1, y: 2, scale: 0 },
      }),
    );
    expect(ShellSavedView.read(get)).toEqual({});
  });

  test("reads nothing when the stored text is not JSON, and says why", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      expect(ShellSavedView.read(store("{oops").get)).toEqual({});
      expect(warn).toHaveBeenCalledWith(
        "Atlas could not read the saved view",
        expect.any(SyntaxError),
      );
    } finally {
      warn.mockRestore();
    }
  });

  test("writes the view as JSON, and a blocked storage changes nothing", () => {
    const { kept, get } = store(null);
    ShellSavedView.write({ selected: "day-rate" }, get);
    expect(kept.get(ShellSavedView.key)).toBe('{"selected":"day-rate"}');
    expect(() =>
      ShellSavedView.write({}, () => {
        throw new Error("blocked");
      }),
    ).not.toThrow();
  });
});
