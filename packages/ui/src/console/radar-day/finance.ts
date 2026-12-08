import type { MonthAmount, MonthHours } from "./types";

/** One bar of a chart around a zero line, in per cent of the chart's height. */
export interface Bar {
  label: string;
  amount: number;
  top: number;
  height: number;
  below: boolean;
}

const round = (n: number) => Math.round(n * 10) / 10;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Words and chart sizes for Radar's Finance area. */
export class FinanceWords {
  /** An amount with its currency mark and a true minus: "−£1,200". */
  static money(amount: number, unit: string): string {
    const whole = Math.abs(Math.round(amount)).toLocaleString("en-GB");
    return `${amount < 0 ? "−" : ""}${unit}${whole}`;
  }

  /** A number of hours to one decimal place. */
  static round(hours: number): number {
    return round(hours);
  }

  /** Hours as "12.5 h". */
  static hours(hours: number): string {
    return `${round(hours)} h`;
  }

  /** Bars for each month around a zero line, so a loss hangs below it. */
  static bars(months: readonly MonthAmount[]): { zero: number; bars: Bar[] } {
    const max = Math.max(0, ...months.map((m) => m.amount));
    const min = Math.min(0, ...months.map((m) => m.amount));
    const span = max - min || 1;
    const zero = round((max / span) * 100);
    return {
      zero,
      bars: months.map((m) => {
        const height = round((Math.abs(m.amount) / span) * 100);
        return {
          label: m.month,
          amount: m.amount,
          top: m.amount >= 0 ? round(zero - height) : zero,
          height,
          below: m.amount < 0,
        };
      }),
    };
  }

  /** The clients that logged hours in any month, most hours first. */
  static hourClients(months: readonly MonthHours[]): string[] {
    const totals = new Map<string, number>();
    for (const m of months)
      for (const [client, hours] of Object.entries(m.hours))
        totals.set(client, (totals.get(client) ?? 0) + hours);
    return [...totals]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([client]) => client);
  }

  /** A month as YYYY-MM in short words, "Nov 2026"; any other text as it is. */
  static month(month: string): string {
    const found = /^(\d{4})-(\d{2})$/.exec(month);
    const name = found ? MONTHS[Number(found[2]) - 1] : undefined;
    return found && name ? `${name} ${found[1]}` : month;
  }

  /** The share of the forecast's widest row that a number of hours takes, in per cent. */
  static share(hours: number, widest: number): number {
    return widest > 0 ? round((hours / widest) * 100) : 0;
  }
}
