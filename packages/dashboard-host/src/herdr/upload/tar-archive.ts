import type { UploadFile } from "./types";

/** A tar block, in bytes. */
const BLOCK = 512;

/** Python's tarfile pads an archive to a whole record of 20 blocks. */
const RECORD = 20 * BLOCK;

/**
 * A tar archive of plain files at its top level, readable only by their
 * owner, byte for byte as Python's `tarfile` writes it in USTAR format:
 * mode 0600, owner and group 0 with no names, time 0, no device numbers
 * (Python leaves them empty for a plain file), two empty blocks at
 * the end, padded to a 10240-byte record. Names must fit the header's 100
 * bytes, as `UploadNames.safe` makes them.
 */
export class TarArchive {
  /** The archive of these files, in their order. */
  static of(files: readonly UploadFile[]): Uint8Array {
    let size = 2 * BLOCK;
    for (const file of files)
      size += BLOCK + Math.ceil(file.data.length / BLOCK) * BLOCK;
    size = Math.ceil(size / RECORD) * RECORD;
    const out = new Uint8Array(size);
    let at = 0;
    for (const file of files) {
      out.set(TarArchive.header(file.name, file.data.length), at);
      out.set(file.data, at + BLOCK);
      at += BLOCK + Math.ceil(file.data.length / BLOCK) * BLOCK;
    }
    return out;
  }

  /** One file's 512-byte header, as Python's `TarInfo.tobuf(USTAR_FORMAT)` gives it. */
  static header(name: string, length: number): Uint8Array {
    const header = new Uint8Array(BLOCK);
    const encoder = new TextEncoder();
    const put = (text: string, offset: number, width: number) =>
      header.set(encoder.encode(text).subarray(0, width), offset);
    const octal = (value: number, width: number) =>
      `${value.toString(8).padStart(width - 1, "0")}\0`;
    put(name, 0, 100);
    put(octal(0o600, 8), 100, 8);
    put(octal(0, 8), 108, 8);
    put(octal(0, 8), 116, 8);
    put(octal(length, 12), 124, 12);
    put(octal(0, 12), 136, 12);
    put("        ", 148, 8);
    put("0", 156, 1);
    put("ustar\u000000", 257, 8);
    const checksum = header.reduce((sum, byte) => sum + byte, 0);
    put(`${checksum.toString(8).padStart(6, "0")}\0`, 148, 7);
    return header;
  }
}
