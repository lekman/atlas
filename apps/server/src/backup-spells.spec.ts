import { describe, expect, test } from "bun:test";

import { BackupAlert } from "./backup-alert";
import { BackupSpells } from "./backup-spells";
import { openDatabase } from "./database";
import { appendEvent } from "./store";

const at = "2026-12-17T12:00:00.000Z";

describe("BackupSpells", () => {
  test("finds no spell in an empty log", () => {
    expect(BackupSpells.open(openDatabase(":memory:"))).toBeNull();
  });

  test("finds the spell the last backup signal opened", () => {
    const database = openDatabase(":memory:");
    appendEvent(database, BackupAlert.signal("failing", "atlas:backup:a", at));
    appendEvent(database, {
      type: "agent-message",
      from: "schema",
      to: "gaps-watch",
      text: "Hold releases",
    });
    expect(BackupSpells.open(database)).toEqual({
      key: "atlas:backup:a",
      since: at,
    });
  });

  test("finds none once the last backup signal closed it", () => {
    const database = openDatabase(":memory:");
    appendEvent(database, BackupAlert.signal("failing", "atlas:backup:a", at));
    appendEvent(database, BackupAlert.signal("cleared", "atlas:backup:a", at));
    expect(BackupSpells.open(database)).toBeNull();
  });
});
