import { type RefObject, useEffect, useRef, useState } from "react";

import { BeamAnswer } from "../BeamAnswer";
import { BeamDesk, type BeamDeskState } from "../beam-desk";
import { BeamLayout } from "../beam-layout";
import { BeamList } from "../BeamList";
import { type BeamFeed, Beams } from "../beams";
import { BeamWindow } from "../BeamWindow";
import { MapPanel } from "../MapPanel";
import { OpenComms } from "../OpenComms";

/** Props of the Map's Beams panel and its details window. */
export type MapBeamsProps = Readonly<{
  feed: BeamFeed;
  /** The panel's state, which the screen holds so a click on a ship can open a beam. */
  desk: BeamDeskState;
  /** Called with a change to the panel's state. */
  onDesk(change: (desk: BeamDeskState) => BeamDeskState): void;
  /** Called with the ship of the beam the window shows, so the camera follows it. */
  onFollow(ship: string): void;
  /** The needs-you colour, for the pill, the dots and the holding pattern. */
  waiting: string;
  /** Still under reduced motion: no shrink, grow or pulse. */
  still: boolean;
}>;

/** The height of a box in pixels, kept as it changes; zero where nothing can measure it. */
function useHeight(box: RefObject<HTMLElement | null>): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const element = box.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => setHeight(element.offsetHeight));
    watch.observe(element);
    return () => watch.disconnect();
  }, [box]);
  return height;
}

/**
 * Beams at bottom centre: the questions agents ask the reader, and one of
 * them in a window above. The list starts collapsed and never opens by
 * itself; its pill counts the beams and pulses while any waits. Open comms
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
}: MapBeamsProps) {
  const box = useRef<HTMLElement>(null);
  const latest = useRef(feed.beams);
  latest.current = feed.beams;
  const height = useHeight(box);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  // The last answer: on its beam when it failed (no text), or on the list once its beam left.
  type Notice = { key: string | null; text: string | null };
  const [notice, setNotice] = useState<Notice | null>(null);
  const shown = Beams.shown(feed.beams, desk.sent);
  const beam = shown.find((b) => b.key === desk.open) ?? null;

  const keys = feed.beams.map((b) => b.key).join("\n");
  useEffect(() => onDesk((d) => BeamDesk.sync(d, feed.beams)), [keys]);
  useEffect(() => {
    if (beam?.ship) onFollow(beam.ship);
  }, [beam?.key]);

  const send = (key: string, asker: string, text: string) => {
    setNotice(null);
    void feed.onSend(key, text).then((ok) => {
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
        corner="bottom-center"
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
          <OpenComms
            on={desk.comms}
            onChange={(on) => onDesk((d) => BeamDesk.comms(d, feed.beams, on))}
          />
        }
      >
        <BeamList
          beams={shown}
          open={desk.open}
          waiting={waiting}
          now={feed.now}
          onSelect={(key) => onDesk((d) => BeamDesk.select(d, key))}
          notice={notice?.key === null ? notice.text : null}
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
            beams={shown}
            draft={drafts[beam.key] ?? ""}
            onDraft={(text) =>
              setDrafts((all) => ({ ...all, [beam.key]: text }))
            }
            pending={feed.pending === beam.key}
            status={
              notice?.key === beam.key
                ? (notice.text ??
                  feed.failed ??
                  "The answer was not sent. Try again.")
                : null
            }
            onSelect={(key) => onDesk((d) => BeamDesk.select(d, key))}
            onSend={(text) => send(beam.key, beam.asker, text)}
            onCopy={() => feed.onCopy(beam.key)}
          />
        </BeamWindow>
      ) : null}
    </>
  );
}
