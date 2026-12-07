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

/** Words and chart sizes for Radar's Finance area. */
export class FinanceWords {
  /** An amount with its currency mark and a true minus: "−£1,200". */
  static money(amount: number, unit: string): string {
    const whole = Math.abs(Math.round(amount)).toLocaleString("en-GB");
    return `${amount < 0 ? "−" : ""}${unit}${whole}`;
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

  /** The clients that logged hours in any month, in the order given, then any others. */
  static hourClients(
    months: readonly MonthHours[],
    order: readonly string[],
  ): string[] {
    const seen = new Set(months.flatMap((m) => Object.keys(m.hours)));
    return [
      ...order.filter((c) => seen.has(c)),
      ...[...seen].filter((c) => !order.includes(c)),
    ];
  }

  /** The share of the forecast's widest row that a number of hours takes, in per cent. */
  static share(hours: number, widest: number): number {
    return widest > 0 ? round((hours / widest) * 100) : 0;
  }
}
