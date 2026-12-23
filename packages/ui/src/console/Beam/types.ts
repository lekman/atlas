import type { WaitingItem } from "../../sidebar/waiting/model";

/** One ask that waits on the operator, with the client it belongs to, if any. */
export interface BeamRow {
  item: WaitingItem;
  /** The client key, or null when the ask names none. */
  client: string | null;
}
