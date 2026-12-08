import type { SoundCue, SoundSettings as Sound } from "@atlas/worlds/looks";

import type { FocusRing, RailSide } from "../layout";
import { MenuSettings } from "../MenuSettings";
import { SectionHeading } from "../SectionHeading";
import type { Section } from "../sections";
import { SoundSettings } from "../SoundSettings";

/** What the settings screen shows and reports. */
export interface ConsoleSettingsProps {
  /** The sound settings kept on this device. */
  sound: Sound;
  /** Called with the whole sound settings after any change. */
  onSound(sound: Sound): void;
  /** Plays one cue, so the reader hears what they are switching on. */
  onPreview(cue: SoundCue): void;
  /** How fresh the worklist is: "Live", "Synced 08:15", and why. */
  sync: { text: string; title: string; tone?: "normal" | "err" };
  /** The menu's edge, and a change to it. Leave out to show no menu choice. */
  railSide?: RailSide;
  onRailSide?(side: RailSide): void;
  /** The menu's sections in order, and a change to it. Leave out to show no order list. */
  railOrder?: readonly Section[];
  onRailOrder?(order: Section[]): void;
  /** The sections hidden from the menu, and a change to them. Leave out to show no switches. */
  railHidden?: readonly Section[];
  onRailHidden?(hidden: Section[]): void;
  /** When the focus outline shows, and a change to it. Leave out to show no choice. */
  focusRing?: FocusRing;
  onFocusRing?(ring: FocusRing): void;
}

/**
 * The console's settings, as the sidebar keeps them on this device: the
 * menu's edge and the order of its sections, when the focus outline
 * shows, the sound switches and volume, and the background ambience. The
 * console has one look, so there is no choice of world or lighting. A
 * change applies and is saved at once.
 */
export function ConsoleSettings({
  sound,
  onSound,
  onPreview,
  sync,
  railSide,
  onRailSide,
  railOrder,
  onRailOrder,
  railHidden,
  onRailHidden,
  focusRing,
  onFocusRing,
}: ConsoleSettingsProps) {
  return (
    <div className="console-settings">
      <SectionHeading title="Settings" />
      <p
        className="console-settings-sync"
        data-tone={sync.tone ?? "normal"}
        title={sync.title}
      >
        Worklist: {sync.text}
      </p>

      {railSide && onRailSide ? (
        <MenuSettings
          side={railSide}
          onSide={onRailSide}
          focusRing={focusRing}
          onFocusRing={onFocusRing}
          order={railOrder}
          onOrder={onRailOrder}
          hidden={railHidden}
          onHidden={onRailHidden}
        />
      ) : null}

      <SoundSettings sound={sound} onSound={onSound} onPreview={onPreview} />
    </div>
  );
}
