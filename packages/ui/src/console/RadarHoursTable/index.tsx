import { FinanceWords, type MonthHours } from "../radar-day";

/** What the RadarHoursTable component draws from. */
export interface RadarHoursTableProps {
  /** The hours logged per client in each month, oldest first. */
  months: readonly MonthHours[];
}

/** The hours logged per client in each month, most hours first, with a total row. */
export function RadarHoursTable({ months }: RadarHoursTableProps) {
  const clients = FinanceWords.hourClients(months);
  const total = (m: MonthHours) =>
    Object.values(m.hours).reduce((sum, h) => sum + h, 0);
  if (!months.length) return null;
  return (
    <section className="console-radar-card" aria-labelledby="radar-hours">
      <h2 id="radar-hours">Hours by month</h2>
      <div className="console-radar-scroll">
        <table className="console-radar-table">
          <thead>
            <tr>
              <th scope="col">Client</th>
              {months.map((m) => (
                <th key={m.month} scope="col">
                  {FinanceWords.month(m.month)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {clients.map((c) => (
              <tr key={c}>
                <th scope="row">{c}</th>
                {months.map((m) => (
                  <td key={m.month}>{FinanceWords.round(m.hours[c] ?? 0)}</td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">Total</th>
              {months.map((m) => (
                <td key={m.month}>{FinanceWords.round(total(m))}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
