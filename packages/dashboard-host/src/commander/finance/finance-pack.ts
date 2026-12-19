// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { MarkdownScan } from "../../core/markdown-scan";
import { type PythonDict, PythonValues } from "../python-values";

const MONTHS_CHARTED = 12;
const MONTHS_OF_HOURS = 6;

/**
 * Admin's finance pack: read from JSON text or a Markdown note's first
 * ```json block, and trimmed to what Radar draws. The pack is real money:
 * nothing here logs or keeps it.
 */
export class FinancePack {
  /** A pack from JSON text, or from the first ```json block of a Markdown note; null when neither is an object. */
  static parse(text: string): PythonDict | null {
    for (const source of [text, MarkdownScan.jsonBlock(text)]) {
      if (!source) continue;
      let value: unknown;
      try {
        value = JSON.parse(source);
      } catch {
        // not JSON: try the next source
        continue;
      }
      if (PythonValues.isDict(value)) return value;
    }
    return null;
  }

  /** Only what Radar draws: the figures, movements, forecast, bank, equity check and the months. */
  static trim(pack: PythonDict): PythonDict {
    const get = (key: string) => PythonValues.get(pack, key);
    const forecast = PythonValues.isDict(get("forecast"))
      ? (get("forecast") as PythonDict)
      : {};
    const bank = PythonValues.isDict(get("bank"))
      ? (get("bank") as PythonDict)
      : null;
    const equity = PythonValues.isDict(get("equity"))
      ? (get("equity") as PythonDict)
      : {};
    const keep: PythonDict = {};
    for (const key of ["checkPassed", "cashAfterTax", "nextTaxDue"])
      if (Object.hasOwn(equity, key)) keep[key] = equity[key] ?? null;
    return {
      date: get("date"),
      readAt: get("readAt"),
      profitUnit: get("profitUnit"),
      tiles: FinancePack.rows(get("tiles"), ["k", "v", "s"]),
      movements: FinancePack.rows(get("movements"), ["date", "what", "amount"]),
      movementsNote: get("movementsNote"),
      forecast: {
        title: PythonValues.get(forecast, "title"),
        note: PythonValues.get(forecast, "note"),
        rows: FinancePack.rows(PythonValues.get(forecast, "rows"), [
          "client",
          "loggedHours",
          "estimateHours",
          "amount",
        ]),
      },
      bank:
        bank && PythonValues.truthy(bank)
          ? {
              total: PythonValues.get(bank, "total"),
              accounts: FinancePack.rows(PythonValues.get(bank, "accounts"), [
                "name",
                "amount",
              ]),
            }
          : null,
      equity: keep,
      profitByMonth: FinancePack.rows(get("profitByMonth"), [
        "month",
        "amount",
      ]).slice(-MONTHS_CHARTED),
      bankByMonth: FinancePack.rows(get("bankByMonth"), [
        "month",
        "balance",
        "amount",
      ]).slice(-MONTHS_CHARTED),
      hoursByMonth: FinancePack.lastMonths(
        FinancePack.rows(get("hoursByMonth"), ["month", "client", "hours"]),
        MONTHS_OF_HOURS,
      ),
    };
  }

  /** The objects of a list, each with only the keys given. */
  static rows(value: unknown, keys: readonly string[]): PythonDict[] {
    if (!Array.isArray(value)) return [];
    return value.filter(PythonValues.isDict).map((row) => {
      const kept: PythonDict = {};
      for (const key of keys)
        if (Object.hasOwn(row, key)) kept[key] = row[key] ?? null;
      return kept;
    });
  }

  /** The rows of the last `count` months the rows name. */
  static lastMonths(rows: PythonDict[], count: number): PythonDict[] {
    const month = (row: PythonDict) =>
      PythonValues.str(PythonValues.get(row, "month"));
    const named = rows
      .filter((row) => PythonValues.truthy(row.month))
      .map(month);
    const months = new Set([...new Set(named)].sort().slice(-count));
    return rows.filter((row) => months.has(month(row)));
  }
}
