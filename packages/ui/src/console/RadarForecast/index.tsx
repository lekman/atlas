import { FinanceWords, type RadarFinance } from "../radar-day";

/** What the RadarForecast component draws from. */
export interface RadarForecastProps {
  /** The month's forecast: its title, a note and a row per client. */
  forecast: RadarFinance["forecast"];
}

/**
 * The month's earnings forecast: for each client a bar of the hours logged
 * so far, filled, and the hours still estimated, outlined, with what they
 * earn at the end of the row, as Admin wrote it.
 */
export function RadarForecast({ forecast }: RadarForecastProps) {
  const widest = Math.max(
    0,
    ...forecast.rows.map((r) => r.logged + r.estimated),
  );
  return (
    <section className="console-radar-card" aria-labelledby="radar-forecast">
      <h2 id="radar-forecast">{forecast.title || "Forecast"}</h2>
      {forecast.note ? (
        <p className="console-radar-quiet">{forecast.note}</p>
      ) : null}
      {forecast.rows.length === 0 ? (
        <p className="console-radar-quiet">No forecast in the pack.</p>
      ) : (
        <ul className="console-radar-forecast">
          {forecast.rows.map((r) => (
            <li key={r.client}>
              <span className="console-radar-title">{r.client}</span>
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
                  style={{
                    width: `${FinanceWords.share(r.estimated, widest)}%`,
                  }}
                />
              </span>
              <span className="console-radar-amount">{r.amount}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="console-radar-quiet">
        Logged, filled · estimated to the month's end, outlined
      </p>
    </section>
  );
}
