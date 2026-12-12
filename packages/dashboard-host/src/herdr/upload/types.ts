/** One file sent with a message, after its name is made safe and its base64 decoded. */
export interface UploadFile {
  /** The name it is written under, safe and unique in its message. */
  name: string;
  /** Its bytes. */
  data: Uint8Array;
}

/** What `herdr_upload` answers. */
export interface UploadAnswer {
  /** The terminal's full address, with its machine. */
  address: string;
  /** The new folder the files landed in, on the terminal's machine. */
  folder: string;
  /** Each file's path, in the order the files were given. */
  paths: string[];
  /** When the files were written, in ISO time. */
  fetchedAt: string;
}

/** The longest name a file keeps, in characters. */
export const UPLOAD_NAME_MAX = 100;

/** The most bytes one file may hold. */
export const UPLOAD_FILE_MAX: number = 10 * 1024 * 1024;

/** The most bytes all files of one message may hold. */
export const UPLOAD_TOTAL_MAX: number = 25 * 1024 * 1024;

/** The most files one message may carry. */
export const UPLOAD_FILES_MAX = 20;
