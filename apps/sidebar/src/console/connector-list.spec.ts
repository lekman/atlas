import { expect, test } from "bun:test";
import type { ConnectorChoice } from "@atlas/ui/console/connector-settings";

import { ConnectorList, type ConnectorListState } from "./connector-list";

const monday = (connected: boolean): ConnectorChoice[] => [
  { id: "monday", name: "monday.com", fields: [], connected },
];

/** A list whose reads the test answers, in any order. */
function setUp() {
  const reads: PromiseWithResolvers<ConnectorChoice[]>[] = [];
  const shown: ConnectorListState[] = [];
  const list = new ConnectorList(
    () => {
      const read = Promise.withResolvers<ConnectorChoice[]>();
      reads.push(read);
      return read.promise;
    },
    (state) => void shown.push(state),
  );
  return { list, reads, shown };
}

test("an older answer that arrives last is not shown", async () => {
  const { list, reads, shown } = setUp();
  const both = [list.refresh(), list.refresh()];
  reads[1]?.resolve(monday(false));
  reads[0]?.resolve(monday(true));
  await Promise.all(both);
  expect(shown).toEqual([{ connectors: monday(false), failed: false }]);
});

test("a confirmed change shows also when the read after it fails", async () => {
  const { list, reads, shown } = setUp();
  const first = list.refresh();
  reads[0]?.resolve(monday(false));
  await first;
  const change = list.changed("monday", true);
  reads[1]?.reject(new Error("gone"));
  await change;
  expect(shown.at(-1)).toEqual({ connectors: monday(true), failed: true });
});
