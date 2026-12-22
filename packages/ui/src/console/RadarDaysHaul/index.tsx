import { ClosedWork } from "@atlas/core";
import type { DayStates, DayView } from "@atlas/starmap-ui";
import { DayWords } from "@atlas/starmap-ui";

import { type LiveHaul, LiveHauls } from "../radar-day";
import { HaulCard } from "./HaulCard";
import { WrapDetails } from "./WrapDetails";

/** What the RadarDaysHaul component draws from, and what it reports. */
export interface RadarDaysHaulProps {
  /** The evening wrap, or null before it has run. */
  wrap: DayView["wrap"] | null;
  /** A client's name, by its key. */
  clientName(client: string): string;
  /** The haul so far from the task log, shown until the wrap runs; left out, the area says when the wrap comes. */
  live?: LiveHaul | null;
  /** Each task's state now, by task id; a task dropped since the wrap no longer counts. */
  states?: DayStates;
  /** Where the open or closed list is kept; left out, the browser's storage. */
  storage?: Pick<Storage, "getItem" | "setItem"> | null;
}

/** The questions answered, under the sums, when there were any. */
function Answered({ count }: { count: number }) {
  const words = LiveHauls.answered(count);
  return words ? <p className="console-radar-quiet">{words}</p> : null;
}

/** During the day: today's work from the task log, with its list folded. */
function LiveCard({
  live,
  clientName,
  storage,
}: Omit<RadarDaysHaulProps, "wrap" | "live"> & { live: LiveHaul }) {
  const summary = (
    <>
      <p className="console-radar-figure">{LiveHauls.words(live)}</p>
      <Answered count={live.questions} />
    </>
  );
  return (
    <HaulCard summary={summary} storage={storage}>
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
    </HaulCard>
  );
}

/** After the wrap: the work it counted, each task once, with its list folded. */
function WrapCard({
  wrap,
  clientName,
  storage,
  states = {},
}: Omit<RadarDaysHaulProps, "wrap" | "live"> & {
  wrap: NonNullable<DayView["wrap"]>;
}) {
  const kept = wrap.done.filter((t) => states[t.id] !== "dropped");
  const { work } = ClosedWork.split(kept, (t) => ({
    client: t.clientId,
    title: t.title,
    day: "",
    question: false,
  }));
  const sum = DayWords.sum(work);
  const summary = (
    <>
      <p className="console-radar-figure">
        {DayWords.doneCount(work.length)} · {sum.xp} XP · {sum.ore} ore
      </p>
      <Answered count={wrap.answered ?? 0} />
    </>
  );
  return (
    <HaulCard summary={summary} storage={storage}>
      <WrapDetails wrap={wrap} work={work} clientName={clientName} />
    </HaulCard>
  );
}

/**
 * Day's haul: what the evening wrap found. During the day, with `live`,
 * it counts the work closed so far from the task log, its XP and its pull
 * requests, and the questions answered on a line of their own without XP.
 * The sums always show; the list of tasks, what moved, the promise and
 * tomorrow fold away behind one button and start closed. Before the wrap
 * runs and with no log, the area says when it comes, so the space reads as
 * part of the day rather than as missing.
 */
export function RadarDaysHaul({
  wrap,
  clientName,
  live = null,
  storage,
  states,
}: RadarDaysHaulProps) {
  if (wrap)
    return (
      <WrapCard
        wrap={wrap}
        clientName={clientName}
        storage={storage}
        states={states}
      />
    );
  if (live)
    return <LiveCard live={live} clientName={clientName} storage={storage} />;
  return (
    <section className="console-radar-card" aria-labelledby="radar-haul">
      <h2 id="radar-haul">Day's haul</h2>
      <p className="console-radar-quiet">
        The wrap fills this in at the end of the day.
      </p>
    </section>
  );
}
