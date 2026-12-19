// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { FinanceWords, type MonthAmount } from "../radar-day";

/** What the RadarFinanceBars component draws from, and what it reports. */
export interface RadarFinanceBarsProps {
  /** The chart's name, which is also its accessible name. */
  title: string;
  /** One amount per month, oldest first. */
  months: readonly MonthAmount[];
  /** The currency mark. */
  unit: string;
}

/**
 * Bars for each month around a zero line, so a loss hangs below it. A
 * loss is outlined rather than coloured, because money is not a status
 * and the console's red is kept for what is blocked. Each bar carries its
 * amount in words, and the chart lists every month for screen readers.
 * On a phone, where twelve amounts do not fit under the bars, Amounts by
 * month opens them as a table.
 */
export function RadarFinanceBars({
  title,
  months,
  unit,
}: RadarFinanceBarsProps) {
  const { zero, bars } = FinanceWords.bars(months);
  if (!months.length) return null;
  const summary = months
    .map(
      (m) =>
        `${FinanceWords.month(m.month)} ${FinanceWords.money(m.amount, unit)}`,
    )
    .join(", ");
  return (
    <figure className="console-radar-card console-radar-chart">
      <figcaption>{title}</figcaption>
      <div
        className="console-radar-bars"
        role="img"
        aria-label={`${title}: ${summary}`}
      >
        <span className="console-radar-zero" style={{ top: `${zero}%` }} />
        {bars.map((bar) => (
          <span key={bar.label} className="console-radar-bar-slot">
            <span
              className="console-radar-month-bar"
              data-below={bar.below || undefined}
              style={{ top: `${bar.top}%`, height: `${bar.height}%` }}
            />
          </span>
        ))}
      </div>
      <ol className="console-radar-bar-labels" aria-hidden="true">
        {bars.map((bar) => (
          <li key={bar.label}>
            <span>{FinanceWords.money(bar.amount, unit)}</span>
            <span className="console-radar-quiet">
              {FinanceWords.month(bar.label).split(" ")[0]}
            </span>
          </li>
        ))}
      </ol>
      <details className="console-radar-bar-values">
        <summary>Amounts by month</summary>
        <table className="console-radar-table">
          <tbody>
            {months.map((m) => (
              <tr key={m.month}>
                <th scope="row">{FinanceWords.month(m.month)}</th>
                <td>{FinanceWords.money(m.amount, unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
