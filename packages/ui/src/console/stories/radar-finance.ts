/** An invented finance pack for the redesigned Radar's stories. Every amount is made up. */
import type { RadarFinance } from "../radar-day";

/** A month of a small consultancy, with a quiet February. */
export const storyFinance: RadarFinance = {
  unit: "£",
  asOf: "2026-03-12T06:00:00Z",
  tiles: [
    { label: "Invoiced in March", amount: 18400, note: "4 invoices" },
    { label: "Unpaid", amount: 9200, note: "2 due by 28 Mar" },
    {
      label: "Forecast for March",
      amount: 31600,
      note: "Logged and estimated hours",
    },
    { label: "In the bank", amount: 42750, note: "3 accounts" },
  ],
  movements: [
    { date: "2026-03-11", what: "Payment from Kestrel Freight", amount: 6400 },
    { date: "2026-03-10", what: "Office rent", amount: -1150 },
    { date: "2026-03-09", what: "Cloud hosting", amount: -312 },
    { date: "2026-03-06", what: "Payment from Meridian Bank", amount: 4800 },
    { date: "2026-03-05", what: "Accountant", amount: -420 },
  ],
  forecast: [
    { client: "halcyon", logged: 46, estimated: 34, amount: 12000 },
    { client: "kestrel", logged: 28, estimated: 22, amount: 7500 },
    { client: "larchwood", logged: 12, estimated: 20, amount: 4800 },
    { client: "meridian", logged: 24, estimated: 24, amount: 7300 },
  ],
  bank: {
    total: 42750,
    accounts: [
      { name: "Current account", amount: 18750 },
      { name: "Tax reserve", amount: 16000 },
      { name: "Savings", amount: 8000 },
    ],
  },
  bankByMonth: [
    { month: "Oct", amount: 31200 },
    { month: "Nov", amount: 35800 },
    { month: "Dec", amount: 33100 },
    { month: "Jan", amount: 38900 },
    { month: "Feb", amount: 36400 },
    { month: "Mar", amount: 42750 },
  ],
  profitByMonth: [
    { month: "Oct", amount: 6100 },
    { month: "Nov", amount: 7400 },
    { month: "Dec", amount: 2300 },
    { month: "Jan", amount: 8200 },
    { month: "Feb", amount: -1400 },
    { month: "Mar", amount: 5300 },
  ],
  hoursByMonth: [
    {
      month: "Jan",
      hours: { halcyon: 72, kestrel: 40, larchwood: 18, meridian: 30 },
    },
    {
      month: "Feb",
      hours: { halcyon: 64, kestrel: 22, larchwood: 26, meridian: 28 },
    },
    {
      month: "Mar",
      hours: { halcyon: 46, kestrel: 28, larchwood: 12, meridian: 24 },
    },
  ],
  warning:
    "A full equity release leaves too little cash for the tax due on 31 Mar.",
};
