import { Beams, type MapBeam } from "./beams";

/** The Beams panel's own state on this screen. */
export type BeamDeskState = Readonly<{
  /** The list is expanded. It starts collapsed and opens only when the reader asks. */
  listOpen: boolean;
  /** The beam in the details window, by key, or null when the window is closed. */
  open: string | null;
  /** Open comms: the oldest unanswered beam opens by itself, and the next after each answer. */
  comms: boolean;
  /** Beams closed without an answer while comms was on; they stay listed. */
  skipped: readonly string[];
  /** Beams answered here, hidden until the list drops them. */
  sent: readonly string[];
}>;

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((k, i) => k === b[i]);

/** The last answer: on its beam when it failed (no text), or on the list once its beam left. */
export type BeamNotice = Readonly<{ key: string | null; text: string | null }>;

/**
 * How the Beams panel moves between states. Every change takes the beams
 * that wait, so Open comms can open the next one at once.
 */
export class BeamDesk {
  /** Collapsed, no window, comms off. */
  /** What the open beam's answer line says: the notice on it, or why its answer failed; null for none. */
  static status(
    notice: BeamNotice | null,
    key: string,
    failed: string | null,
  ): string | null {
    if (notice?.key !== key) return null;
    return notice.text ?? failed ?? "The answer was not sent. Try again.";
  }

  static initial(): BeamDeskState {
    return { listOpen: false, open: null, comms: false, skipped: [], sent: [] };
  }

  /** The list expanded or collapsed. Collapsing closes the window, unless comms is on. */
  static toggleList(desk: BeamDeskState): BeamDeskState {
    const listOpen = !desk.listOpen;
    return {
      ...desk,
      listOpen,
      open: listOpen || desk.comms ? desk.open : null,
    };
  }

  /** A beam picked from the list or by the arrows: the window shows it. */
  static select(desk: BeamDeskState, key: string): BeamDeskState {
    return { ...desk, open: key };
  }

  /** A ship clicked on the map: its beam opens with the list, or null when it raised none. */
  static pickShip(
    desk: BeamDeskState,
    beams: readonly MapBeam[],
    ship: string,
  ): BeamDeskState | null {
    const key = Beams.ofShip(Beams.waiting(beams, desk.sent), ship);
    return key ? { ...desk, listOpen: true, open: key } : null;
  }

  /** The window's X: with comms on, the beam is skipped for now and the next opens. */
  static close(desk: BeamDeskState, beams: readonly MapBeam[]): BeamDeskState {
    const skipped =
      desk.comms && desk.open ? [...desk.skipped, desk.open] : desk.skipped;
    return BeamDesk.advance({ ...desk, open: null, skipped }, beams);
  }

  /** An answer went out: the beam leaves the list, and with comms on the next opens. */
  static answered(
    desk: BeamDeskState,
    beams: readonly MapBeam[],
    key: string,
  ): BeamDeskState {
    return BeamDesk.advance(
      {
        ...desk,
        open: desk.open === key ? null : desk.open,
        sent: [...desk.sent, key],
      },
      beams,
    );
  }

  /** Open comms ticked or cleared. Ticking clears the skips and opens the oldest beam. */
  static comms(
    desk: BeamDeskState,
    beams: readonly MapBeam[],
    on: boolean,
  ): BeamDeskState {
    // Ticking opens the oldest beam, whatever was open; clearing keeps the window.
    const open = on && !desk.comms ? null : desk.open;
    return BeamDesk.advance({ ...desk, comms: on, open, skipped: [] }, beams);
  }

  /**
   * The state after the beams changed: a beam that no longer waits leaves
   * the window, the skips and the answered, and with comms on the next
   * opens. The same state comes back when nothing changed.
   */
  static sync(desk: BeamDeskState, beams: readonly MapBeam[]): BeamDeskState {
    const keys = new Set(beams.map((b) => b.key));
    const skipped = desk.skipped.filter((k) => keys.has(k));
    const sent = desk.sent.filter((k) => keys.has(k));
    const waiting = Beams.waiting(beams, sent);
    const open =
      desk.open && waiting.some((b) => b.key === desk.open) ? desk.open : null;
    const next = BeamDesk.advance({ ...desk, open, skipped, sent }, beams);
    const unchanged =
      next.open === desk.open &&
      same(next.skipped, desk.skipped) &&
      same(next.sent, desk.sent);
    return unchanged ? desk : next;
  }

  /** With comms on and no window open, the oldest beam not skipped opens. */
  static advance(
    desk: BeamDeskState,
    beams: readonly MapBeam[],
  ): BeamDeskState {
    if (!desk.comms || desk.open) return desk;
    const next = Beams.waiting(beams, desk.sent).find(
      (b) => !desk.skipped.includes(b.key),
    );
    return next ? { ...desk, open: next.key } : desk;
  }
}
