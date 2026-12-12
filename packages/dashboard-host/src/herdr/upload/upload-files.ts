import { PythonText } from "../../core/python-text";
import { HerdrError } from "../errors";
import { StrictBase64 } from "./strict-base64";
import {
  UPLOAD_FILE_MAX,
  UPLOAD_FILES_MAX,
  UPLOAD_TOTAL_MAX,
  type UploadFile,
} from "./types";
import { UploadNames } from "./upload-names";

/** The longest base64 text one file may arrive as: `-(-UPLOAD_FILE_MAX // 3) * 4`. */
const ENCODED_MAX = Math.ceil(UPLOAD_FILE_MAX / 3) * 4;

/** Megabytes, as Python's `n // 2**20`. */
const megabytes = (bytes: number): number => Math.floor(bytes / 2 ** 20);

/** A JSON object (Python's `isinstance(x, dict)`). */
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The files a message carries, checked and decoded (Python's `herdr_upload.decode`). */
export class UploadFiles {
  /**
   * Each file's safe name and bytes, checked against the caps, with names
   * made unique (see `UploadNames.unique`). A file's base64 is measured
   * before it is decoded, so an oversized one is never decoded.
   */
  static decode(files: unknown): UploadFile[] {
    if (!Array.isArray(files) || files.length === 0)
      throw new HerdrError("files must list at least one file");
    if (files.length > UPLOAD_FILES_MAX)
      throw new HerdrError(
        `at most ${UPLOAD_FILES_MAX} files go with one message`,
      );
    const out: UploadFile[] = [];
    let total = 0;
    for (const item of files as unknown[]) {
      if (!isObject(item) || typeof item.data !== "string")
        throw new HerdrError("each file needs a name and its data in base64");
      const name = UploadNames.safe(PythonText.of(item.name));
      if (PythonText.length(item.data) > ENCODED_MAX)
        throw new HerdrError(
          `${name} is over the ${megabytes(UPLOAD_FILE_MAX)} MB limit for one file`,
        );
      const data = StrictBase64.decode(item.data);
      if (data === null) throw new HerdrError(`${name} isn't valid base64`);
      if (data.length > UPLOAD_FILE_MAX)
        throw new HerdrError(
          `${name} is over the ${megabytes(UPLOAD_FILE_MAX)} MB limit for one file`,
        );
      total += data.length;
      if (total > UPLOAD_TOTAL_MAX)
        throw new HerdrError(
          `the files are over the ${megabytes(UPLOAD_TOTAL_MAX)} MB limit for one message`,
        );
      out.push({ name, data });
    }
    const names = UploadNames.unique(out.map((file) => file.name));
    return out.map((file, i) => ({
      name: names[i] ?? file.name,
      data: file.data,
    }));
  }
}
