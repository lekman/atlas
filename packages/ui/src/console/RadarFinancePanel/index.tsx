import { FinanceWords, type RadarFinance } from "../radar-day";
import { RadarFinanceBars } from "../RadarFinanceBars";
import { RadarForecast } from "../RadarForecast";
import { RadarHoursTable } from "../RadarHoursTable";
import { RadarMovements } from "../RadarMovements";

/** What the RadarFinancePanel component draws from, and what it reports. */
export interface RadarFinancePanelProps {
  /** The finance pack from the Admin session. */
  finance: RadarFinance;
  /** The clients in the console's order. */
  clientOrder: readonly string[];
  /** A client's name, by its key. */
  clientName(client: string): string;
}

/**
 * Radar's Finance area, the day report's Finance tab in the console's
 * look: four figures across the top, then the forecast beside the bank,
 * the bank balance and profit by month, and the hours by month. A warning
 * from Admin, such as too little cash for the next tax payment, sits above
 * the figures in amber, because it needs the reader.
 */
export function RadarFinancePanel({
  finance,
  clientOrder,
  clientName,
}: RadarFinancePanelProps) {
  const asOf = new Date(finance.asOf).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  return (
    <div className="console-radar-finance">
      {finance.warning ? (
        <p className="console-radar-warning" role="status">
          {finance.warning}
        </p>
      ) : null}
      <ul className="console-radar-tiles" aria-label={`Figures as of ${asOf}`}>
        {finance.tiles.map((tile) => (
          <li key={tile.label} className="console-radar-card">
            <span className="console-radar-quiet">{tile.label}</span>
            <strong className="console-radar-figure">
              {FinanceWords.money(tile.amount, finance.unit)}
            </strong>
            <span className="console-radar-quiet">{tile.note}</span>
          </li>
        ))}
      </ul>
      <div className="console-radar-columns">
        <RadarForecast
          rows={finance.forecast}
          unit={finance.unit}
          clientName={clientName}
        />
        <RadarMovements
          movements={finance.movements}
          bank={finance.bank}
          unit={finance.unit}
        />
      </div>
      <div className="console-radar-columns">
        <RadarFinanceBars
          title="Bank balance by month"
          months={finance.bankByMonth}
          unit={finance.unit}
        />
        <RadarFinanceBars
          title="Profit per month"
          months={finance.profitByMonth}
          unit={finance.unit}
        />
      </div>
      <RadarHoursTable
        months={finance.hoursByMonth}
        clientOrder={clientOrder}
        clientName={clientName}
      />
    </div>
  );
}
