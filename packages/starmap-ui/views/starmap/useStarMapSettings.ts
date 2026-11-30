import type { StarMapSettings } from "@atlas/starmap";
import { useCallback, useContext, useState } from "react";

import { StarMapSettingsStore } from "./designs";
import { Screen } from "./screen";

/** A screen narrower than a phone held upright, where the panels start as pills. */
const narrow = () => (globalThis.innerWidth ?? 1024) < 640;

/**
 * The reader's Star Map settings, read once from the store the app
 * provides, and a change that applies them and keeps them there. The Map
 * and the console's Settings both use it, so a choice made in one shows in
 * the other the next time it opens.
 */
export function useStarMapSettings(): [
  StarMapSettings,
  (next: StarMapSettings) => void,
] {
  const store = useContext(StarMapSettingsStore);
  const [settings, setSettings] = useState(() =>
    Screen.initial(store.load(), narrow()),
  );
  const change = useCallback(
    (next: StarMapSettings) => {
      setSettings(next);
      store.save(next);
    },
    [store],
  );
  return [settings, change];
}
