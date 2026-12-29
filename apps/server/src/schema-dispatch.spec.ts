import { describe, expect, test } from "bun:test";
import { getTableColumns, getTableName, type Table } from "drizzle-orm";
import * as tables from "./schema-dispatch";

describe("schema-dispatch", () => {
  const expected: [string, string, string][] = [
    ["dispatchDecisions", "dispatch_decisions", "signalKey"],
    ["dispatchDelegations", "dispatch_delegations", "taskId"],
    ["accountSwitchDecisions", "account_switch_decisions", "agentId"],
    ["accountLimits", "account_limits", "resetsAt"],
  ];

  test.each(expected)(
    "%s is the table %s with a %s column",
    (key, sqlName, column) => {
      const table = (tables as unknown as Record<string, Table>)[key] as Table;
      expect(getTableName(table)).toBe(sqlName);
      expect(Object.keys(getTableColumns(table))).toContain(column);
    },
  );
});
