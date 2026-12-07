/**
 * The shapes the redesigned Radar draws: the areas it has, the meetings on
 * its calendar, and the finance pack. Finance mirrors the fields of the
 * Admin session's pack that the day report's Finance tab reads; Radar
 * keeps its own copy, so the view builds without the pack.
 */

/** An area of Radar, each behind its own tab. */
export type RadarArea = "day" | "meetings" | "tickets" | "finance";

/** How much of the calendar shows: one day or the working week. */
export type CalendarSpan = "day" | "week";

/** A meeting on the calendar grid. */
export interface RadarMeeting {
  id: string;
  /** The client key it belongs to. */
  client: string;
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  where?: string | null;
  /** The meeting's join link, shown only when it starts with https://. */
  join?: string | null;
  /** How many people are invited. */
  who?: number;
}

/** One figure at the top of Finance, such as the month's invoiced amount. */
export interface FinanceTile {
  label: string;
  amount: number;
  /** One line under the figure, such as "Due 28 Mar". */
  note: string;
}

/** Money in or out of the bank, as Admin listed it. */
export interface FinanceMovement {
  date: string;
  what: string;
  amount: number;
}

/** Hours logged and still estimated for one client this month. */
export interface ForecastRow {
  client: string;
  logged: number;
  estimated: number;
  /** The earnings the hours make at the client's rate. */
  amount: number;
}

/** An amount for one month, such as the bank balance at its end. */
export interface MonthAmount {
  month: string;
  amount: number;
}

/** The hours logged for each client in one month, by client key. */
export interface MonthHours {
  month: string;
  hours: Readonly<Record<string, number>>;
}

/** The finance pack, as Radar reads it. */
export interface RadarFinance {
  /** The currency mark the amounts are in, such as "£". */
  unit: string;
  /** When Admin wrote the pack, ISO 8601. */
  asOf: string;
  tiles: readonly FinanceTile[];
  movements: readonly FinanceMovement[];
  forecast: readonly ForecastRow[];
  bank: {
    total: number;
    accounts: ReadonlyArray<{ name: string; amount: number }>;
  };
  bankByMonth: readonly MonthAmount[];
  profitByMonth: readonly MonthAmount[];
  hoursByMonth: readonly MonthHours[];
  /** A warning Admin raised, such as too little cash for the next tax payment. */
  warning?: string | null;
}
