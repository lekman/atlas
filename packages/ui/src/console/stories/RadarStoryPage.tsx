// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
/**
 * The redesigned Radar inside the console at a fixed screen size, with
 * invented data, for the design review. It holds what a real page would:
 * the area, the calendar span, the meeting picked and the fleet.
 */
import type { DayView } from "@atlas/starmap-ui";
import { useState } from "react";

import "../console.css";
import "../fonts";

import { ConsoleFrame } from "../ConsoleFrame";
import type { CalendarSpan, RadarArea, RadarMeeting } from "../radar-day";
import { RadarCalendar } from "../RadarCalendar";
import { RadarDashboard } from "../RadarDashboard";
import { RadarDayPanel } from "../RadarDayPanel";
import { RadarFinancePanel } from "../RadarFinancePanel";
import { RadarMeetingDetail } from "../RadarMeetingDetail";
import { RadarTicketBoard } from "../RadarTicketBoard";
import { storyFleets } from "./ConsoleStoryFrame";
import {
  STORY_NOW,
  storyClientName,
  storyFinance,
  storyMeetings,
  storyMorning,
  storyStates,
  storyTickets,
} from "./radar-day";

/** What a Radar page story opens on. */
export interface RadarStoryPageProps {
  /** The screen size in CSS pixels. */
  width: number;
  height: number;
  /** The area the story opens on. */
  area?: RadarArea;
  /** The calendar span the story opens on; when left out, the calendar picks from its own width. */
  span?: CalendarSpan;
  /** The day report; the morning when left out. */
  day?: DayView | null;
  /** Whether the finance pack reached Atlas. */
  withFinance?: boolean;
}

/** The console on its Radar section, showing the redesigned dashboard. */
export function RadarStoryPage({
  width,
  height,
  area = "day",
  span,
  day = storyMorning,
  withFinance = true,
}: RadarStoryPageProps) {
  const [shown, setShown] = useState<RadarArea>(area);
  const [calendarSpan, setSpan] = useState<CalendarSpan | null>(span ?? null);
  const [picked, setPicked] = useState<RadarMeeting | null>(null);
  const [calendarDay, setCalendarDay] = useState(STORY_NOW);
  const [fleetId, setFleetId] = useState("work");
  const list = (
    <RadarDashboard
      area={shown}
      onArea={setShown}
      onScope={() => undefined}
      day={
        <RadarDayPanel
          day={day}
          states={storyStates}
          now={STORY_NOW}
          statesAt={STORY_NOW}
          meetings={storyMeetings}
          clientName={storyClientName}
          onOpenTask={() => undefined}
          onOpenCalendar={() => setShown("meetings")}
        />
      }
      meetings={
        <>
          <RadarCalendar
            meetings={storyMeetings}
            now={STORY_NOW}
            day={calendarDay}
            onDay={setCalendarDay}
            span={calendarSpan}
            onSpan={setSpan}
            selectedId={picked?.id ?? null}
            onSelect={setPicked}
            clientName={storyClientName}
          />
          {picked ? (
            <RadarMeetingDetail meeting={picked} clientName={storyClientName} />
          ) : null}
        </>
      }
      tickets={
        <RadarTicketBoard
          tickets={storyTickets}
          clientName={storyClientName}
          onPlan={() => undefined}
          onOpenTask={() => undefined}
        />
      }
      finance={
        withFinance ? <RadarFinancePanel finance={storyFinance} /> : null
      }
    />
  );
  return (
    <div
      style={{
        width,
        height,
        transform: "translateZ(0)",
        outline: "1px dashed #5b6b8c",
      }}
    >
      <ConsoleFrame
        initialWidth={width}
        fleets={storyFleets}
        fleetId={fleetId}
        onFleetChange={setFleetId}
        score={21}
        relay={{ kind: "live" }}
        section="radar"
        counts={{ beam: 3, radar: 5 }}
        list={list}
        wide
        detail={null}
        onSelectSection={() => undefined}
        onBack={() => undefined}
        onSettings={() => undefined}
      />
    </div>
  );
}
