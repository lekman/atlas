import {
  FinanceWords,
  type MonthAmount,
  type MonthHours,
  type RadarFinance,
} from "@atlas/ui/console";

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const objects = (value: unknown): Fields[] =>
  Array.isArray(value) ? value.filter(isObject) : [];

const text = (value: unknown): string | null =>
  typeof value === "string"
    ? value
    : typeof value === "number" && Number.isFinite(value)
      ? String(value)
      : null;

const number = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const isMonth = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}$/.test(value);

/** The rows of a by-month list with a month and a number, the first key found winning. */
const months = (value: unknown, keys: readonly string[]): MonthAmount[] =>
  objects(value).flatMap((row) => {
    const amount = keys.map((k) => number(row[k])).find((n) => n !== null);
    return isMonth(row.month) && amount != null
      ? [{ month: row.month, amount }]
      : [];
  });

/** Rows of {month, client, hours}, gathered into one row per month, oldest first. */
const hours = (value: unknown): MonthHours[] => {
  const byMonth = new Map<string, Record<string, number>>();
  for (const row of objects(value)) {
    const client = text(row.client);
    const logged = number(row.hours);
    if (!isMonth(row.month) || !client || logged === null) continue;
    const month = byMonth.get(row.month) ?? {};
    month[client] = (month[client] ?? 0) + logged;
    byMonth.set(row.month, month);
  }
  return [...byMonth]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([month, h]) => ({ month, hours: h }));
};

/** The tax warning the day report gives when a full release leaves too little cash. */
const warning = (equity: unknown, unit: string): string | null => {
  if (!isObject(equity) || equity.checkPassed !== false) return null;
  const due =
    typeof equity.nextTaxDue === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(equity.nextTaxDue)
      ? ` due on ${equity.nextTaxDue}`
      : "";
  const cash = number(equity.cashAfterTax);
  const short =
    cash !== null && cash < 0
      ? `: short by ${FinanceWords.money(-cash, unit)}`
      : "";
  return `A full release does not leave enough cash for the tax${due}${short}.`;
};

/**
 * Reads the host's `admin_pack` answer into Radar's finance shape. Every
 * field is checked here: a row in a shape Radar does not know is dropped,
 * and the rest still shows. No pack, or one without a date, gives null,
 * and Radar leaves its Finance tab out. Nothing read here is stored.
 */
export class FinancePack {
  /**
   * Whether the pack shown comes from before Radar last opened: Radar is
   * open, and no read has answered since. The figures then wait for the
   * new read and say so.
   */
  static refreshing(
    open: boolean,
    liveAt: number | null | undefined,
    openedAt: number,
  ): boolean {
    return open && (liveAt ?? 0) < openedAt;
  }

  /** The pack in Radar's shape, or null when there is none. */
  static read(value: unknown): RadarFinance | null {
    const pack = isObject(value) ? value.pack : null;
    if (!isObject(pack) || typeof pack.date !== "string") return null;
    const unit = text(pack.profitUnit) ?? "";
    const forecast = isObject(pack.forecast) ? pack.forecast : {};
    const bank = isObject(pack.bank) ? pack.bank : null;
    return {
      date: pack.date,
      unit,
      tiles: objects(pack.tiles).flatMap((t) => {
        const label = text(t.k);
        const value = text(t.v);
        return label && value !== null
          ? [{ label, value, note: text(t.s) ?? "" }]
          : [];
      }),
      movements: objects(pack.movements).flatMap((m) => {
        const what = text(m.what);
        const amount = text(m.amount);
        return what && amount !== null
          ? [{ date: text(m.date) ?? "", what, amount }]
          : [];
      }),
      movementsNote: text(pack.movementsNote),
      forecast: {
        title: text(forecast.title) ?? "",
        note: text(forecast.note) ?? "",
        rows: objects(forecast.rows).flatMap((r) => {
          const client = text(r.client);
          return client
            ? [
                {
                  client,
                  logged: number(r.loggedHours) ?? 0,
                  estimated: number(r.estimateHours) ?? 0,
                  amount: text(r.amount) ?? "",
                },
              ]
            : [];
        }),
      },
      bank: bank
        ? {
            total: text(bank.total) ?? "",
            accounts: objects(bank.accounts).flatMap((a) => {
              const name = text(a.name);
              const amount = text(a.amount);
              return name && amount !== null ? [{ name, amount }] : [];
            }),
          }
        : null,
      bankByMonth: months(pack.bankByMonth, ["balance", "amount"]),
      profitByMonth: months(pack.profitByMonth, ["amount"]),
      hoursByMonth: hours(pack.hoursByMonth),
      warning: warning(pack.equity, unit),
      newerUnreadable: isObject(value) && value.newerUnreadable === true,
    };
  }
}
