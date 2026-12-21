// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { DayView } from "@atlas/starmap-ui";
import { DayWords } from "@atlas/starmap-ui";

import { type LiveHaul, LiveHauls } from "../radar-day";

/** What the RadarDaysHaul component draws from, and what it reports. */
export interface RadarDaysHaulProps {
  /** The evening wrap, or null before it has run. */
  wrap: DayView["wrap"] | null;
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** The haul so far from the task log, shown until the wrap runs; left out, the area says when the wrap comes. */
  live?: LiveHaul | null;
}

/**
 * Day's haul: what the evening wrap found. During the day, with `live`,
 * it counts the tasks closed so far from the task log, their XP and their
 * pull requests, and names each task. Done tasks with their XP and
 * ore added up, the tasks moved and where to, those held by an agent,
 * whether today's promise was kept and what tomorrow starts with. Before
 * the wrap runs the area says when it comes, so the space reads as part of
 * the day rather than as missing.
 */
export function RadarDaysHaul({
  wrap,
  clientName,
  live = null,
}: RadarDaysHaulProps) {
  if (!wrap && live)
    return (
      <section className="console-radar-card" aria-labelledby="radar-haul">
        <h2 id="radar-haul">Day's haul</h2>
        <p className="console-radar-figure">{LiveHauls.words(live)}</p>
        <ul className="console-radar-list">
          {live.done.map((t) => (
            <li key={t.ref} data-standing="done">
              {t.title}{" "}
              <span className="console-radar-quiet">
                {clientName(t.customer)}
              </span>
            </li>
          ))}
        </ul>
        <p className="console-radar-quiet">
          So far today, from the task log. The wrap adds what moved.
        </p>
      </section>
    );
  if (!wrap)
    return (
      <section className="console-radar-card" aria-labelledby="radar-haul">
        <h2 id="radar-haul">Day's haul</h2>
        <p className="console-radar-quiet">
          The wrap fills this in at the end of the day.
        </p>
      </section>
    );
  const sum = DayWords.sum(wrap.done);
  return (
    <section className="console-radar-card" aria-labelledby="radar-haul">
      <h2 id="radar-haul">Day's haul</h2>
      <p className="console-radar-figure">
        {DayWords.doneCount(wrap.done.length)} · {sum.xp} XP · {sum.ore} ore
      </p>
      <ul className="console-radar-list">
        {wrap.done.map((t) => (
          <li key={t.id} data-standing="done">
            {t.title}{" "}
            <span className="console-radar-quiet">
              {clientName(t.clientId)}
            </span>
          </li>
        ))}
        {wrap.moved.map((t) => (
          <li key={t.id} data-standing="moved">
            {t.title}{" "}
            <span className="console-radar-quiet">
              moves to {DayWords.day(t.to)}
            </span>
          </li>
        ))}
        {wrap.held.map((t) => (
          <li key={t.id} data-standing="open">
            {t.title}{" "}
            <span className="console-radar-quiet">held by {t.claimedBy}</span>
          </li>
        ))}
      </ul>
      {wrap.promiseKept ? (
        <p>
          <strong>Promise: {DayWords.kept(wrap.promiseKept.answer)}.</strong>{" "}
          {wrap.promiseKept.evidence}
        </p>
      ) : null}
      {wrap.tomorrow.length ? (
        <>
          <h3>Tomorrow</h3>
          <ul className="console-radar-list">
            {wrap.tomorrow.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
