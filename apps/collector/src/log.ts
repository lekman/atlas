/** Writes a line to the collector's log, after the time. */
export const log = (...a: unknown[]) =>
  console.log(new Date().toISOString(), ...a);
