import { type ForecastRow, FinanceWords } from "../radar-day";

/** What the RadarForecast component draws from, and what it reports. */
export interface RadarForecastProps {
  /** Hours logged and still estimated per client this month. */
  rows: readonly ForecastRow[];
  /** The currency mark. */
  unit: string;
  /** A client's name, by its key. */
  clientName(client: string): string;
}

/**
 * The month's earnings forecast: for each client a bar of the hours logged
 * so far, filled, and the hours still estimated, outlined, with what they
 * earn at the end of the row. The total under it is the month's forecast.
 */
export function RadarForecast({ rows, unit, clientName }: RadarForecastProps) {
  const widest = Math.max(0, ...rows.map((r) => r.logged + r.estimated));
  const total = rows.reduce((sum, r) => sum + r.amount, 0);
  return (
    <section className="console-radar-card" aria-labelledby="radar-forecast">
      <h2 id="radar-forecast">Forecast</h2>
      <ul className="console-radar-forecast">
        {rows.map((r) => (
          <li key={r.client}>
            <span className="console-radar-title">{clientName(r.client)}</span>
            <span
              className="console-radar-hours-bar"
              role="img"
              aria-label={`${FinanceWords.hours(r.logged)} logged, ${FinanceWords.hours(r.estimated)} estimated`}
            >
              <span
                data-part="logged"
                style={{ width: `${FinanceWords.share(r.logged, widest)}%` }}
              />
              <span
                data-part="estimated"
                style={{ width: `${FinanceWords.share(r.estimated, widest)}%` }}
              />
            </span>
            <span className="console-radar-amount">
              {FinanceWords.money(r.amount, unit)}
            </span>
          </li>
        ))}
      </ul>
      <p className="console-radar-quiet">
        Logged, filled · estimated, outlined · {FinanceWords.money(total, unit)}{" "}
        in all
      </p>
    </section>
  );
}
