/**
 * Helpers the console's hook specs share: run a hook once, and a runtime
 * that answers from handlers and records every call.
 */
import {
  createFakeRuntime,
  Runtime,
  type FakeRuntime,
  type ToolHandler,
} from "@atlas/runtime";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/**
 * Runs a hook once, as a component's first render on the server does, and
 * returns what it gave. Effects never run, and a state change after the
 * render changes nothing, so a spec reads the first render and the calls a
 * callback makes.
 */
export function probe<T>(hook: () => T): T {
  const out: { value?: T; ran: boolean } = { ran: false };
  function Probe() {
    out.value = hook();
    out.ran = true;
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  if (!out.ran) throw new Error("the hook did not run");
  return out.value as T;
}

/** A page runtime over a fake host, with the fake to read its calls. */
export function fakeRuntime(
  tools: Record<string, ToolHandler> = {},
  docs: Record<string, unknown> = {},
): { runtime: Runtime; fake: FakeRuntime } {
  const fake = createFakeRuntime({ tools, docs });
  return { runtime: new Runtime(fake), fake };
}

/** Lets every promise that is already settled run its callbacks. */
export const settle = () => new Promise((done) => setTimeout(done, 0));

/** The configuration the sidebar's modules read when they load, set before they are imported. */
export function defineSidebarConfig(): void {
  (globalThis as { __SIDEBAR_CONFIG__?: unknown }).__SIDEBAR_CONFIG__ = {
    clients: [],
    trackers: [],
  };
}

/**
 * Runs `body` with an in-memory `localStorage` on the global object, as a
 * browser has, and takes it away after. Returns what was kept.
 */
export async function withStorage(
  body: (kept: Map<string, string>) => void | Promise<void>,
  start: Record<string, string> = {},
): Promise<Map<string, string>> {
  const kept = new Map(Object.entries(start));
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, String(v)),
      removeItem: (k: string) => void kept.delete(k),
    },
  });
  try {
    await body(kept);
  } finally {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
  return kept;
}
