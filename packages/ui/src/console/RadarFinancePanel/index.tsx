// biome-ignore-all lint/style/useImportType: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json

import { RadarFinanceBars } from "../RadarFinanceBars";
import { RadarForecast } from "../RadarForecast";
import { RadarHoursTable } from "../RadarHoursTable";
import { RadarMovements } from "../RadarMovements";
import { type RadarFinance } from "../radar-day";

/** What the RadarFinancePanel component draws from. */
export interface RadarFinancePanelProps {
  /** The finance pack from the Admin session, read on the reader's own machine. */
  finance: RadarFinance;
}

/**
 * Radar's Finance area, the day report's Finance tab in the console's
 * look: Admin's figures across the top, then the forecast beside the bank,
 * the bank balance and profit by month, and the hours by month. Amounts
 * show as Admin wrote them. A warning from Admin, such as too little cash
 * for the next tax payment, sits above the figures in amber, because it
 * needs the reader.
 */
export function RadarFinancePanel({ finance }: RadarFinancePanelProps) {
  const day = new Date(`${finance.date}T12:00:00Z`).toLocaleDateString(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    },
  );
  return (
    <div className="console-radar-finance">
      {finance.warning ? (
        <p className="console-radar-warning" role="status">
          {finance.warning}
        </p>
      ) : null}
      {finance.newerUnreadable ? (
        <p className="console-request" role="status">
          A newer pack could not be read, so these figures are from Admin's pack
          of {day}.
        </p>
      ) : (
        <p className="console-radar-quiet">Admin's pack of {day}</p>
      )}
      <ul className="console-radar-tiles" aria-label={`Figures of ${day}`}>
        {finance.tiles.map((tile) => (
          <li key={tile.label} className="console-radar-card">
            <span className="console-radar-quiet">{tile.label}</span>
            <strong className="console-radar-figure">{tile.value}</strong>
            <span className="console-radar-quiet">{tile.note}</span>
          </li>
        ))}
      </ul>
      <div className="console-radar-columns">
        <RadarForecast forecast={finance.forecast} />
        <RadarMovements
          movements={finance.movements}
          note={finance.movementsNote}
          bank={finance.bank}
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
      <RadarHoursTable months={finance.hoursByMonth} />
    </div>
  );
}
