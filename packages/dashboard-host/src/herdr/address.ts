/** A terminal address as `hc` prints it (`t8`, `server/t8`), or a name given with --name. */
const PATTERN =
  /^(?:[A-Za-z0-9][A-Za-z0-9._-]{0,63}\/)?[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

/** Herdr terminal addresses: which machine a terminal is on, and how each side writes it. */
export class Address {
  /** Whether the text is a whole terminal address (Python's `ADDRESS.fullmatch`). */
  static valid(address: string): boolean {
    return PATTERN.test(address);
  }

  /** (machine, terminal): `server/t8` is on server, `t3` on this computer (`local`). */
  static split(address: string, local: string): [string, string] {
    const slash = address.lastIndexOf("/");
    if (slash < 0) return [local, address];
    return [address.slice(0, slash) || local, address.slice(slash + 1)];
  }

  /** The address `hc` takes for a terminal on this computer: without this computer's name. */
  static forHc(address: string, local: string): string {
    return local && address.startsWith(`${local}/`)
      ? address.slice(local.length + 1)
      : address;
  }

  /** The address the console reads: a terminal on this computer gets this computer's name. */
  static full(address: string, local: string): string {
    return address.includes("/") || !local ? address : `${local}/${address}`;
  }
}
