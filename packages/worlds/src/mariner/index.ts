// biome-ignore-all lint/plugin/@lekman/biome-config/barrel-only-reexports: baseline in architecture.json
import type { World } from "../types";
import { marinerPainter } from "./canvas";
import { marinerPhrases, marinerReadout, marinerStillMap } from "./language";
import { marinerLook } from "./look";
import { marinerStatusNames, marinerVocabulary } from "./vocabulary";

export const mariner: World = {
  ...marinerLook,
  vocabulary: marinerVocabulary,
  statusNames: marinerStatusNames,
  painter: marinerPainter,
  phrases: marinerPhrases,
  readout: marinerReadout,
  stillMap: marinerStillMap,
};
