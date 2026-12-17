import { expect, test } from "bun:test";

import { EditorFrame } from "./editor-frame";

/** A page in a frame, with what it remembers and what it tells its parent. */
function framed(parent: string | undefined, hash = "") {
  const remembered: string[] = [];
  const told: unknown[] = [];
  let click: ((event: Event) => void) | undefined;
  const page = {
    location: { hash, ancestorOrigins: parent ? [parent] : [] },
    parent: { postMessage: (message: unknown) => void told.push(message) },
    document: {
      addEventListener: (_: string, listener: unknown) => {
        click = listener as typeof click;
      },
    },
  };
  EditorFrame.start(page, (client) => void remembered.push(client));
  /** Clicks inside a link with this address, and says whether the browser was stopped from opening it. */
  const press = (href: string | null) => {
    let stopped = false;
    const target = { closest: () => (href === null ? null : { href }) };
    const preventDefault = () => {
      stopped = true;
    };
    click?.({ target, preventDefault } as unknown as Event);
    return stopped;
  };
  return { remembered, told, press, listens: () => click !== undefined };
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

test("it opens on the repository's client, and ignores anything else in the address", () => {
  expect(framed(editor, "#client=halcyon").remembered).toEqual(["halcyon"]);
  for (const hash of ["", "#client=", "#client=A%20B", "#other=1"])
    expect(framed(editor, hash).remembered).toEqual([]);
});

test("a browser tab and another site's frame get nothing", () => {
  for (const parent of [undefined, "https://site.example"]) {
    const { remembered, told, listens } = framed(parent, "#client=halcyon");
    expect(told).toEqual([]);
    expect(remembered).toEqual([]);
    expect(listens()).toBe(false);
  }
});
