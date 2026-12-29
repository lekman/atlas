import { expect, mock, test } from "bun:test";
import type { Dataset } from "@atlas/core";
import { sampleDataset } from "@atlas/fixtures";
import type { ReactElement } from "react";

import { FakeStream } from "../tests/live-harness";
import type { LiveLink } from "./live-link";

type Shell = ReactElement<Pick<LiveLink, "subscribe"> & { dataset: Dataset }>;

test("C4: a late refresh cannot overwrite a newer one at the same sequence", async () => {
  let stream: FakeStream | undefined;
  const pending: Array<(response: Response) => void> = [];
  const notes: string[] = [];
  let stop: (() => void) | undefined;
  const snapshot = (note: string) =>
    Response.json(
      {
        ...sampleDataset,
        agents: sampleDataset.agents.map((a) => ({ ...a, note })),
      },
      { headers: { "x-atlas-sequence": "5" } },
    );
  const saved = ["document", "EventSource", "fetch"].map(
    (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
  );
  mock.module("@atlas/ui/fonts", () => ({}));
  mock.module("@atlas/ui/atlas.css", () => ({}));
  mock.module("@atlas/ui", () => ({ AtlasShell: () => null }));
  mock.module("react-dom/client", () => ({
    createRoot: () => ({
      render(page: ReactElement<{ children: Shell }>) {
        const { dataset, subscribe } = page.props.children.props;
        notes.push(dataset.agents[0]?.note ?? "");
        stop ??= subscribe(() => undefined);
      },
    }),
  }));
  try {
    Object.assign(globalThis, {
      document: { getElementById: () => ({}) },
      EventSource: class extends FakeStream {
        constructor(url: string) {
          super(url);
          stream = this;
        }
      },
      fetch: async (url: string) => {
        if (url.startsWith("/api/events")) return Response.json([]);
        if (url !== "/api/dataset") throw new Error("unexpected request");
        if (!notes.length) return snapshot("initial");
        return new Promise<Response>((resolve) => pending.push(resolve));
      },
    });
    await import("./main");
    await Bun.sleep(0);
    expect(notes).toEqual(["initial"]);
    stream?.dispatchEvent(new Event("refresh"));
    stream?.dispatchEvent(new Event("refresh"));
    expect(pending).toHaveLength(2);
    pending[1]?.(snapshot("newer"));
    await Bun.sleep(0);
    pending[0]?.(snapshot("older"));
    await Bun.sleep(0);
    expect(notes).toEqual(["initial", "newer"]);
  } finally {
    stop?.();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
    mock.restore();
  }
});
