import { type FinanceMovement, FinanceWords } from "../radar-day";

/** What the RadarMovements component draws from, and what it reports. */
export interface RadarMovementsProps {
  /** Money in and out, newest first. */
  movements: readonly FinanceMovement[];
  /** The bank balances, each account and the total. */
  bank: {
    total: number;
    accounts: ReadonlyArray<{ name: string; amount: number }>;
  };
  /** The currency mark. */
  unit: string;
}

/** The bank: each account's balance and the total, then the latest money in and out. */
export function RadarMovements({ movements, bank, unit }: RadarMovementsProps) {
  return (
    <section className="console-radar-card" aria-labelledby="radar-bank">
      <h2 id="radar-bank">
        Bank{" "}
        <span className="console-radar-amount">
          {FinanceWords.money(bank.total, unit)}
        </span>
      </h2>
      <table className="console-radar-table">
        <caption className="console-radar-quiet">Balances</caption>
        <tbody>
          {bank.accounts.map((a) => (
            <tr key={a.name}>
              <th scope="row">{a.name}</th>
              <td>{FinanceWords.money(a.amount, unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="console-radar-table">
        <caption className="console-radar-quiet">Latest movements</caption>
        <tbody>
          {movements.map((m) => (
            <tr key={`${m.date}-${m.what}`}>
              <th scope="row">
                {m.what} <span className="console-radar-quiet">{m.date}</span>
              </th>
              <td>{FinanceWords.money(m.amount, unit)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
