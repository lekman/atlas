import type { BeamFeed } from "@atlas/starmap-ui";
import { createElement } from "react";

import type { WaitingItem } from "../sidebar/waiting/model";
import { beamKey } from "./Beam";
import type { HerdrAskForm } from "./herdr-ask-form";
import type { MapBeamSource } from "./map-beams";
import { MapBeamForm } from "./MapBeamForm";

/**
 * How the Map's beams get a terminal's own answer form. A beam whose ask
 * has a form, a question or a permission prompt the host read, draws
 * that form in its window, and the answer goes out on Beam's own call,
 * handed to the panel so it moves on as after any answer. Any other beam
 * keeps its answer box.
 */
export class MapForms {
  /** The feed with `renderForm`, or the feed as it is when no ask can have a form. */
  static feed(
    feed: BeamFeed,
    source: MapBeamSource,
    formOf: ((item: WaitingItem) => HerdrAskForm | null) | undefined,
  ): BeamFeed {
    if (!formOf) return feed;
    return {
      ...feed,
      renderForm: (key, send) => {
        const item = source.rows?.find((r) => beamKey(r.item) === key)?.item;
        const form = item ? formOf(item) : null;
        if (!item || !form) return null;
        return createElement(MapBeamForm, {
          item,
          form,
          pending: source.pending === key,
          onSend: (answer) => send(source.answer(item, answer)),
        });
      },
    };
  }
}
