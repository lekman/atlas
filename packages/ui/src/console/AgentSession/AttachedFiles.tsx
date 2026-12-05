import { type AttachedFile, Attachments } from "../attachments";

/** What the attached files' chips show. */
export interface AttachedFilesProps {
  /** The files that go with the next message. */
  files: readonly AttachedFile[];
  /** Called with the index of the file to take off. */
  onRemove(index: number): void;
}

/**
 * The files that go with the next message, as hairline chips above the
 * send box: each file's name, its size in the label colour, and a button
 * to take it off, named for the file. Nothing shows with no files.
 */
export function AttachedFiles({ files, onRemove }: AttachedFilesProps) {
  if (!files.length) return null;
  return (
    <ul className="console-attached" aria-label="Attached files">
      {files.map((file, i) => (
        <li key={`${file.name}:${i}`} className="console-attached-file">
          <span className="console-attached-name">{file.name}</span>
          <span className="console-attached-size">
            {Attachments.size(file.size)}
          </span>
          <button
            type="button"
            className="console-attached-remove"
            aria-label={`Remove ${file.name}`}
            onClick={() => onRemove(i)}
          >
            <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false">
              <path d="M3 3l6 6M9 3l-6 6" />
            </svg>
          </button>
        </li>
      ))}
    </ul>
  );
}
