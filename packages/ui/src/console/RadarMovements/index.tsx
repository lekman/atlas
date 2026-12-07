import type { RadarFinance } from "../radar-day";

/** What the RadarMovements component draws from. */
export interface RadarMovementsProps {
  /** Money in and out, newest first. */
  movements: RadarFinance["movements"];
  /** What the movements cover, as Admin wrote it, or null. */
  note: string | null;
  /** The bank balances, each account and the total, or null when the pack has none. */
  bank: RadarFinance["bank"];
}

/** The bank: each account's balance and the total, then the latest money in and out, as Admin wrote them. */
export function RadarMovements({ movements, note, bank }: RadarMovementsProps) {
  return (
    <section className="console-radar-card" aria-labelledby="radar-bank">
      <h2 id="radar-bank">
        Bank{" "}
        {bank ? (
          <span className="console-radar-amount">{bank.total}</span>
        ) : null}
      </h2>
      {bank ? (
        <table className="console-radar-table">
          <caption className="console-radar-quiet">Balances</caption>
          <tbody>
            {bank.accounts.map((a) => (
              <tr key={a.name}>
                <th scope="row">{a.name}</th>
                <td>{a.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {movements.length ? (
        <table className="console-radar-table">
          <caption className="console-radar-quiet">
            {note || "Latest movements"}
          </caption>
          <tbody>
            {movements.map((m, i) => (
              <tr key={`${m.date}-${m.what}-${i}`}>
                <th scope="row">
                  {m.what} <span className="console-radar-quiet">{m.date}</span>
                </th>
                <td>{m.amount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="console-radar-quiet">No movements in the pack.</p>
      )}
    </section>
  );
}
