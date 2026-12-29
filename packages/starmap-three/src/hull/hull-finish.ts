/**
 * What a part is made of, as the hull shader reads it from each vertex:
 * how dark, how bright it glows (a window at 0.25, a lamp at 0.6, a drive
 * at 0.9), and how much metal and roughness it adds to the plating.
 * Gunmetal is a darker grey plate, for frames and armour that stand apart
 * from the bare plating. The last six are for the close-up fittings: an
 * armour panel, duller than plating so a flat face does not mirror the
 * star; painted armour, lighter; soot and heat-stained metal round an
 * engine; a running light; and a bell's glowing throat.
 */
export const FINISH = {
  plate: [0, 0, 0, 0],
  gunmetal: [0.42, 0, 0.22, 0.04],
  dark: [0.8, 0, 0.1, 0.2],
  metal: [0.3, 0, 0.35, -0.1],
  window: [0, 0.25, 0, 0],
  drive: [0, 0.9, 0, 0],
  panel: [0.2, 0, -0.1, 0.3],
  armour: [-0.2, 0, -0.24, 0.26],
  soot: [1, 0, 0.16, 0.36],
  heat: [0.62, 0, 0.5, -0.12],
  lamp: [0, 0.6, 0, 0],
  ember: [0.7, 0.78, 0.3, 0.1],
} as const;
/** The name of a finish a part can have. */
export type Finish = keyof typeof FINISH;
