/**
 * Herdr's terminals as the console reads them, in one place: the host's
 * answer and its words (`herdr-terminal.ts`), whether a terminal waits on
 * the reader (`herdr-waits.ts`), and the terminals joined to Atlas's agents
 * (`herdr-join.ts`).
 */

export {
  HERDR_SYSTEM,
  isOrchestrator,
  type OrchestratorMark,
  withHerdr,
} from "./herdr-join";
export {
  type HerdrBlocked,
  type HerdrDoc,
  type HerdrTerminal,
  herdrReason,
  herdrStatusWord,
  readHerdr,
} from "./herdr-terminal";
export {
  agentNote,
  agentWord,
  herdrDoneAsks,
  herdrLive,
  herdrWaitLine,
  herdrWaits,
} from "./herdr-waits";
