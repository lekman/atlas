// biome-ignore-all lint/plugin/@lekman/biome-config/barrel-only-reexports: baseline in architecture.json
import type { World } from "../types";
import { doctorPainter } from "./canvas";
import { doctorPhrases, doctorReadout, doctorStillMap } from "./language";
import { doctorLook } from "./look";
import { doctorStatusNames, doctorVocabulary } from "./vocabulary";

export const doctor: World = {
  ...doctorLook,
  vocabulary: doctorVocabulary,
  statusNames: doctorStatusNames,
  painter: doctorPainter,
  phrases: doctorPhrases,
  readout: doctorReadout,
  stillMap: doctorStillMap,
};
