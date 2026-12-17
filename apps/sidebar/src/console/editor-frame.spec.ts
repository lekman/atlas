import { expect, test } from "bun:test";

import { ConsoleStorage } from "./console-storage";
import { EditorFrame } from "./editor-frame";

/** A page in a frame, with what it remembers and what it tells its parent. */
function framed(parent: string | undefined, hash = "") {
  const kept = new Map<string, string>();
  const storage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  const told: unknown[] = [];
  const listeners = new Map<string, (event: Event) => void>();
  const page = {
    location: { hash, ancestorOrigins: parent ? [parent] : [] },
    parent: { postMessage: (message: unknown) => void told.push(message) },
    document: {
      addEventListener: (name: string, listener: unknown) =>
        void listeners.set(name, listener as (event: Event) => void),
    },
  };
  EditorFrame.start(page, storage);
  /** Clicks inside a link with this address, and says whether the browser was stopped from opening it. */
  const press = (href: string | null, name = "click", button = 0) => {
    let stopped = false;
    const target = { closest: () => (href === null ? null : { href }) };
    const preventDefault = () => {
      stopped = true;
    };
    const event = { target, preventDefault, button } as unknown as Event;
    listeners.get(name)?.(event);
    return stopped;
  };
  return {
    scope: ConsoleStorage.readText(ConsoleStorage.SCOPE, storage),
    told,
    press,
    listens: listeners.size > 0,
  };
}

const editor = "vscode-webview://1abc";

test("a link is handed to the extension, and other clicks are left alone", () => {
  const { told, press } = framed(editor);
  expect(press("https://tracker.example/HAL-1")).toBe(true);
  expect(press("javascript:alert(1)")).toBe(false);
  expect(press(null)).toBe(false);
  expect(told).toEqual([
    { type: "atlas:ready" },
    { type: "atlas:open", url: "https://tracker.example/HAL-1" },
  ]);
});

test("the middle button opens a link too, and the right one keeps its menu", () => {
  const { told, press } = framed(editor);
  expect(press("https://tracker.example/HAL-1", "auxclick", 2)).toBe(false);
  expect(told).toHaveLength(1);
  expect(press("https://tracker.example/HAL-1", "auxclick", 1)).toBe(true);
  expect(told).toHaveLength(2);
});

test("it opens on the repository's client, and ignores anything else in the address", () => {
  expect(framed(editor, "#client=halcyon").scope).toBe("halcyon");
  for (const hash of ["", "#client=", "#client=A%20B", "#other=1"])
    expect(framed(editor, hash).scope).toBeNull();
});

test("a browser tab and another site's frame get nothing", () => {
  for (const parent of [undefined, "https://site.example"]) {
    const { scope, told, listens } = framed(parent, "#client=halcyon");
    expect(told).toEqual([]);
    expect(scope).toBeNull();
    expect(listens).toBe(false);
  }
});
