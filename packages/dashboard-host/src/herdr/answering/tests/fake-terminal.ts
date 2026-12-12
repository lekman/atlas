import { HerdrTerminals } from "../../terminals";
import type { Clock, Hc, HcRun } from "../../../core/types";

/** What a fake `hc` does with one call's arguments. */
export type HcRunner = (
  args: string[],
  timeout: number,
) => string | Promise<string>;

/** `hc` for specs: each text call goes to a runner a spec sets, as the Python tests replace `herdr.hc`. */
export class FakeHc implements Hc {
  /** Every call's arguments, in order. */
  readonly ran: string[][] = [];

  constructor(public runner: HcRunner) {}

  async text(args: readonly string[], timeoutSeconds: number): Promise<string> {
    this.ran.push([...args]);
    return this.runner([...args], timeoutSeconds);
  }

  async bytes(): Promise<Uint8Array> {
    throw new Error("not used");
  }

  async withInput(): Promise<HcRun> {
    throw new Error("not used");
  }

  installed(): boolean {
    return true;
  }

  async follow(): Promise<void> {
    throw new Error("not used");
  }
}

/** A clock whose pause ends at once, as the Python tests set PAUSE to 0. */
export class FakeClock implements Clock {
  /** Every pause asked for, in seconds. */
  readonly slept: number[] = [];

  now(): Date {
    return new Date("2026-12-11T09:30:00.250Z");
  }

  async sleep(seconds: number): Promise<void> {
    this.slept.push(seconds);
  }

  monotonic(): number {
    return 0;
  }
}

/** Herdr's terminals over a fake `hc`, with the runner given. */
export class FakeTerminals {
  static of(runner: HcRunner): { hc: FakeHc; terminals: HerdrTerminals } {
    const hc = new FakeHc(runner);
    return { hc, terminals: new HerdrTerminals(hc) };
  }
}
