// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
// biome-ignore-all lint/suspicious/noConfusingVoidType: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import { useEffect, useId, useRef, useState } from "react";

import { Attachments } from "../attachments";
import { SlashCommands } from "../slash-commands";
import { AttachedFiles } from "./AttachedFiles";
import { InputControls } from "./InputControls";
import { InputStatus } from "./InputStatus";
import { Lines } from "./lines";
import { MessageBox } from "./MessageBox";
import { SlashMenu } from "./SlashMenu";
import type { SessionInputProps } from "./types";

export type { SessionInputProps } from "./types";

/**
 * The send box under an agent's terminal: the message box, and to its
 * right Slash commands, Attach files and Send. Files dropped on it or
 * pasted into the box are attached as the + button attaches them, and
 * show as chips above the box. A paste's files are added to the files
 * held when they are ready, so a file added or removed meanwhile stays
 * as it is; `held` takes each attach's list at once, so two pastes ready
 * before the next drawing both stay. Under it one quiet line gives the turn's time and tokens, and
 * Sending… or what happened in their place. Send waits while its own
 * message is out, so a double press sends once even when the caller
 * gives no `pending`: a ref stops the second press before React draws
 * the first, and the state draws Send waiting.
 */
export function SessionInput({
  agentName,
  onSend,
  pending = false,
  result = null,
  turn = null,
  working = false,
  commands = null,
  commandsNote = null,
  onCommands = () => undefined,
  draft = null,
}: SessionInputProps) {
  const id = useId();
  const [text, setText] = useState("");
  const [caret, setCaret] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const [notice, setNotice] = useState<SessionInputProps["result"]>(null);
  const [menu, setMenu] = useState(false);
  const inFlight = useRef(false);
  const [sending, setSending] = useState(false);
  const message = Lines.message(text);
  const put = (value: string) => {
    setText(value);
    setCaret((n) => n + 1);
  };
  useEffect(() => {
    if (draft) put(draft.text);
  }, [draft?.key]);
  const held = useRef(files);
  held.current = files;
  const attach = (more: File[]) => {
    const next = Attachments.add(held.current, more);
    setFiles((held.current = next.files));
    setNotice(next.refused ? { tone: "bad", text: next.refused } : null);
  };
  const openMenu = () => {
    onCommands();
    setMenu(true);
  };
  const send = (event?: { preventDefault(): void }) => {
    event?.preventDefault();
    if ((!message && !files.length) || pending || inFlight.current) return;
    inFlight.current = true;
    setSending(true);
    setNotice(null);
    const sent = files;
    // Clear the box once it went, unless the reader wrote something else since.
    void new Promise<boolean | void>((done) => done(onSend(message, sent)))
      .then((went) => {
        if (went === false) return;
        setText((now) => (Lines.message(now) === message ? "" : now));
        setFiles((now) => now.filter((f) => !sent.includes(f)));
      })
      .finally(() => {
        inFlight.current = false;
        setSending(false);
      });
  };
  return (
    <form
      className="console-session-input"
      aria-label={`Send to ${agentName}`}
      onSubmit={send}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        attach(Array.from(e.dataTransfer.files));
      }}
    >
      {menu ? (
        <SlashMenu
          commands={commands}
          note={commandsNote}
          onPick={(name) => {
            setMenu(false);
            put(SlashCommands.insert(text, name));
          }}
          onClose={() => setMenu(false)}
        />
      ) : null}
      <AttachedFiles
        files={files}
        onRemove={(i) => setFiles(files.filter((_, n) => n !== i))}
      />
      <div className="console-session-line">
        <MessageBox
          id={`${id}-box`}
          agentName={agentName}
          text={text}
          caret={caret}
          onText={setText}
          onSlash={openMenu}
          onEnter={send}
          onFiles={attach}
        />
        <InputControls
          slashOpen={menu}
          onSlash={() => (menu ? setMenu(false) : openMenu())}
          onFiles={attach}
          sendWaits={(!message && !files.length) || pending || sending}
        />
      </div>
      <InputStatus
        sending={pending || sending}
        result={notice ?? result}
        turn={turn}
        working={working}
      />
    </form>
  );
}
