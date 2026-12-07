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

/** One figure at the top of Finance, as Admin wrote it: "Bank", "£10,000", "2 accounts". */
export interface FinanceTile {
  label: string;
  value: string;
  /** One line under the figure. */
  note: string;
}

/** Money in or out of the bank, as Admin listed it; the amount is written, with its sign. */
export interface FinanceMovement {
  date: string;
  what: string;
  amount: string;
}

/** Hours logged and still estimated for one client this month, named as Admin names it. */
export interface ForecastRow {
  client: string;
  logged: number;
  estimated: number;
  /** What the hours earn, as Admin wrote it. */
  amount: string;
}

/** An amount for one month, as YYYY-MM, such as the bank balance at its end. */
export interface MonthAmount {
  month: string;
  amount: number;
}

/** The hours logged for each client in one month, by the client's name. */
export interface MonthHours {
  month: string;
  hours: Readonly<Record<string, number>>;
}

/** The finance pack, as Radar reads it. Amounts in text are shown as Admin wrote them. */
export interface RadarFinance {
  /** The day the pack is for, as YYYY-MM-DD. */
  date: string;
  /** The currency mark the charts' numbers are in, such as "£". */
  unit: string;
  tiles: readonly FinanceTile[];
  movements: readonly FinanceMovement[];
  /** What the movements cover, such as "The last seven days". */
  movementsNote: string | null;
  forecast: { title: string; note: string; rows: readonly ForecastRow[] };
  /** The bank balances, or null when the pack has none. */
  bank: {
    total: string;
    accounts: ReadonlyArray<{ name: string; amount: string }>;
  } | null;
  bankByMonth: readonly MonthAmount[];
  profitByMonth: readonly MonthAmount[];
  hoursByMonth: readonly MonthHours[];
  /** A warning Admin raised, such as too little cash for the next tax payment. */
  warning: string | null;
  /** A newer day's pack was there but could not be read, so this one is older than the newest. */
  newerUnreadable: boolean;
}
