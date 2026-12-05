import { HudShape } from "../hud";
import type { SystemStats } from "../stats";
import { StreakMark } from "../StreakMark";
import { TallyLine } from "../TallyLine";

/** Props of one system's stats card. */
export type SystemCardProps = Readonly<{
  /** The system's name, from the map's own data. */
  name: string;
  system: SystemStats;
}>;

/**
 * The stats of the one system the map is scoped to, under the pilot card:
 * today's and this week's tally, and the system's streak. In the galaxy
 * view there is no system in scope, so the map shows no system card.
 * Drawn in the hairline HUD: corner brackets, the name in tracked caps.
 */
export function SystemCard({ name, system }: SystemCardProps) {
  return (
    <section
      aria-label={`${name} stats`}
      style={{
        ...HudShape.panel(10),
        width: "min(280px, 100%)",
        padding: "10px 14px",
        display: "grid",
        gap: 6,
        color: "var(--hud-text)",
        font: "400 13px/1.4 var(--hud-face)",
        pointerEvents: "auto",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <strong
          style={{
            ...HudShape.label,
            fontSize: 12,
            color: "var(--hud-text)",
            flex: 1,
            minWidth: 0,
            overflowWrap: "anywhere",
          }}
        >
          {name}
        </strong>
        <StreakMark days={system.streak} />
      </div>
      <TallyLine label="Today" tally={system.today} />
      <TallyLine label="This week" tally={system.week} />
    </section>
  );
}
