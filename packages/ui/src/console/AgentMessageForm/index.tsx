// biome-ignore-all lint/a11y/useSemanticElements: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { useState } from "react";

/** What the message form sends, and how the last message went. */
export interface AgentMessageFormProps {
  /** The agent's name, for the form's and the box's names. */
  agentName: string;
  /** Called with the message to send through Commander's relay. */
  onMessage(text: string): void;
  /** Called to ask the agent for a status. */
  onNudge(): void;
  /** An action on its way: the buttons wait, nothing else changes. */
  pending?: boolean;
  /** What happened to the last action, in words. */
  result?: { text: string; tone: "ok" | "bad" } | null;
}

/**
 * A message box for an agent outside Herdr, which has no terminal to type
 * into. Send and Nudge each run through Commander's relay to the agent's
 * client.
 */
export function AgentMessageForm({
  agentName,
  onMessage,
  onNudge,
  pending = false,
  result = null,
}: AgentMessageFormProps) {
  const [text, setText] = useState("");
  return (
    <form
      className="console-detail-section console-agent-message"
      aria-label={`Message ${agentName}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim() || pending) return;
        onMessage(text.trim());
        setText("");
      }}
    >
      <h3 className="console-label">Message</h3>
      <label className="console-beam-note">
        <span className="console-visually-hidden">
          Your message to {agentName}
        </span>
        <textarea
          rows={3}
          maxLength={4000}
          value={text}
          placeholder={`Write to ${agentName}`}
          disabled={pending}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      <div
        className="console-detail-actions console-beam-actions"
        role="group"
        aria-label="Agent actions"
      >
        <button
          type="submit"
          className="console-primary"
          aria-disabled={!text.trim() || pending || undefined}
        >
          Send
        </button>
        <button
          type="button"
          className="console-secondary"
          aria-disabled={pending || undefined}
          title="Ask it for a status"
          onClick={() => !pending && onNudge()}
        >
          Nudge
        </button>
      </div>
      {result ? (
        <p
          className="console-beam-status"
          data-tone={result.tone}
          role="status"
        >
          {result.text}
        </p>
      ) : null}
    </form>
  );
}
