import { type DayView, DayWords } from "../day";
import { HudShape } from "../hud";

/** Props of the Stand-up card. */
export type StandupCardProps = Readonly<{
  /** The day's internal stand-up. */
  standup: NonNullable<DayView["standup"]>;
}>;

/** One part of the stand-up: its caps label over its words. */
function Part({ label, text }: { label: string; text: string }) {
  return (
    <div style={{ display: "grid", gap: 1 }}>
      <dt style={HudShape.label}>{label}</dt>
      <dd style={{ margin: 0 }}>{text}</dd>
    </div>
  );
}

/**
 * The internal stand-up in its five parts, as the morning brief stored it:
 * yesterday's good, today's intention and its virtue, whether yesterday's
 * promise was kept, the impediment and who to coordinate with, then the
 * promises for today. A draft the operator has not confirmed says so, so
 * nobody takes it for an agreed plan.
 */
export function StandupCard({ standup }: StandupCardProps) {
  const kept = standup.promiseKept;
  return (
    <section
      aria-label="Stand-up"
      style={{
        ...HudShape.box(12),
        width: "min(280px, 100%)",
        padding: "10px 14px 12px",
        pointerEvents: "auto",
      }}
    >
      <h2 style={{ ...HudShape.title, margin: 0 }}>Stand-up</h2>
      {standup.confirmed ? null : (
        <p style={{ margin: "4px 0 0", ...HudShape.quiet }}>
          A draft, not yet confirmed.
        </p>
      )}
      <dl style={{ margin: "8px 0 0", display: "grid", gap: 8 }}>
        <Part label="Yesterday's good" text={standup.yesterdaysGood} />
        <Part
          label={`Intention · ${DayWords.virtue(standup.virtue)}`}
          text={standup.intention}
        />
        <Part
          label={`Promise · ${DayWords.kept(kept.answer)}`}
          text={kept.evidence}
        />
        <Part label="Impediment" text={standup.impediment} />
        <Part label="Coordination" text={standup.coordination} />
      </dl>
      {standup.promises.length ? (
        <div style={{ ...HudShape.rule, marginTop: 8, paddingTop: 8 }}>
          <h3 style={{ ...HudShape.label, margin: 0 }}>Promised today</h3>
          <ul style={{ margin: "4px 0 0", paddingLeft: 18 }}>
            {standup.promises.map((promise, i) => (
              <li key={`${i}-${promise.text}`}>{promise.text}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
