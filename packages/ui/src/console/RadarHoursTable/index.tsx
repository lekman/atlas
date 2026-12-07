import { FinanceWords, type MonthHours } from "../radar-day";

/** What the RadarHoursTable component draws from, and what it reports. */
export interface RadarHoursTableProps {
  /** The hours logged per client in each month, oldest first. */
  months: readonly MonthHours[];
  /** The clients in the console's order. */
  clientOrder: readonly string[];
  /** A client's name, by its key. */
  clientName(client: string): string;
}

/** The hours logged per client in each month, as a table with a total row. */
export function RadarHoursTable({
  months,
  clientOrder,
  clientName,
}: RadarHoursTableProps) {
  const clients = FinanceWords.hourClients(months, clientOrder);
  const total = (m: MonthHours) =>
    Object.values(m.hours).reduce((sum, h) => sum + h, 0);
  return (
    <section className="console-radar-card" aria-labelledby="radar-hours">
      <h2 id="radar-hours">Hours by month</h2>
      <table className="console-radar-table">
        <thead>
          <tr>
            <th scope="col">Client</th>
            {months.map((m) => (
              <th key={m.month} scope="col">
                {m.month}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {clients.map((c) => (
            <tr key={c}>
              <th scope="row">{clientName(c)}</th>
              {months.map((m) => (
                <td key={m.month}>{m.hours[c] ?? 0}</td>
              ))}
            </tr>
          ))}
          <tr>
            <th scope="row">Total</th>
            {months.map((m) => (
              <td key={m.month}>{total(m)}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </section>
  );
}
