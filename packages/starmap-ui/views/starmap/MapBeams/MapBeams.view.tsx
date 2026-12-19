// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { type ReactNode, useEffect, useRef, useState } from "react";

import { BeamAnswer } from "../BeamAnswer";
import { BeamList } from "../BeamList";
import { BeamWindow } from "../BeamWindow";
import { BeamDesk, type BeamDeskState, type BeamNotice } from "../beam-desk";
import { BeamLayout } from "../beam-layout";
import { BEAM_LIMIT, type BeamFeed, Beams } from "../beams";
import { MapPanel } from "../MapPanel";
import { OpenComms } from "../OpenComms";
import { useHeight } from "../useHeight";

/** Props of the Map's Beams panel and its details window. */
export type MapBeamsProps = Readonly<{
  feed: BeamFeed;
  /** The panel's state, which the screen holds so the centre caption can move out of its way. */
  desk: BeamDeskState;
  /** Called with a change to the panel's state. */
  onDesk(change: (desk: BeamDeskState) => BeamDeskState): void;
  /** Called with the ship of the beam the window shows, so the camera follows it. */
  onFollow(ship: string): void;
  /** The needs-you colour, for the pill, the dots and the holding pattern. */
  waiting: string;
  /** Still under reduced motion: no shrink, grow or pulse. */
  still: boolean;
  /** Called with a beam cleared from the list by hand; without it there is no Clear. */
  onClear?(key: string): void;
  /** More of the panel's options, after Open comms. */
  options?: ReactNode;
}>;

/**
 * Beams at bottom left: agents' questions, one in a window above. The
 * list starts collapsed; its pill counts the beams and pulses. Open comms
 * opens the oldest beam by itself and the next after each answer. The
 * camera follows the ship whose beam the window shows.
 */
export function MapBeams({
  feed,
  desk,
  onDesk,
  onFollow,
  waiting,
  still,
  onClear,
  options,
}: MapBeamsProps) {
  const box = useRef<HTMLElement>(null);
  const latest = useRef(feed.beams);
  latest.current = feed.beams;
  const height = useHeight(box);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<BeamNotice | null>(null);
  const queue = Beams.waiting(feed.beams, desk.sent);
  const shown = queue.slice(0, BEAM_LIMIT);
  const beam = queue.find((b) => b.key === desk.open) ?? null;

  const keys = feed.beams.map((b) => b.key).join("\n");
  useEffect(() => onDesk((d) => BeamDesk.sync(d, feed.beams)), [keys]);
  useEffect(() => {
    if (beam?.ship) onFollow(beam.ship);
  }, [beam?.key, beam?.ship]);

  // An answer on its way, from the answer box or from the beam's own form.
  const send = (key: string, asker: string, sent: Promise<boolean>) => {
    setNotice(null);
    void sent.then((ok) => {
      if (!ok) return setNotice({ key, text: null });
      setDrafts(({ [key]: _, ...rest }) => rest);
      setNotice({ key: null, text: `Sent to ${asker}.` });
      onDesk((d) => BeamDesk.answered(d, latest.current, key));
    });
  };
  // The pill counts every beam that waits; the list shows the oldest ten.
  const n = feed.beams.filter((b) => !desk.sent.includes(b.key)).length;
  return (
    <>
      <MapPanel
        id="beams"
        label="Beams"
        corner="bottom-left"
        width={BeamLayout.WIDTH}
        collapsed={!desk.listOpen}
        still={still}
        onToggle={() => onDesk(BeamDesk.toggleList)}
        boxRef={box}
        pill={{
          count: n,
          call: n ? waiting : null,
          live: desk.comms ? "open comms is on" : null,
          counted: "waiting on you",
        }}
        tools={
          <>
            <OpenComms
              on={desk.comms}
              onChange={(on) =>
                onDesk((d) => BeamDesk.comms(d, feed.beams, on))
              }
            />
            {options}
          </>
        }
      >
        <BeamList
          beams={shown}
          open={desk.open}
          waiting={waiting}
          now={feed.now}
          onSelect={(key) => onDesk((d) => BeamDesk.select(d, key))}
          notice={notice?.key === null ? notice.text : null}
          onClear={onClear}
        />
      </MapPanel>
      {beam ? (
        <BeamWindow
          beam={beam}
          waiting={waiting}
          now={feed.now}
          bottom={BeamLayout.windowBottom(desk.listOpen, height)}
          width={BeamLayout.WIDTH}
          onClose={() => onDesk((d) => BeamDesk.close(d, feed.beams))}
        >
          <BeamAnswer
            key={beam.key}
            beam={beam}
            beams={queue}
            draft={drafts[beam.key] ?? ""}
            onDraft={(text) =>
              setDrafts((all) => ({ ...all, [beam.key]: text }))
            }
            pending={feed.pending === beam.key}
            status={BeamDesk.status(notice, beam.key, feed.failed)}
            onSelect={(key) => onDesk((d) => BeamDesk.select(d, key))}
            onSend={(text) =>
              send(beam.key, beam.asker, feed.onSend(beam.key, text))
            }
            form={feed.renderForm?.(beam.key, (sent) =>
              send(beam.key, beam.asker, sent),
            )}
            onCopy={() => feed.onCopy(beam.key)}
          />
        </BeamWindow>
      ) : null}
    </>
  );
}
