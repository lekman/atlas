// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { PythonJson } from "../../core/python-json";
import { PythonText } from "../../core/python-text";
import { ShortText } from "../short-text";
import { type JsonObject, PythonValue } from "./python-value";
import { TranscriptSteps } from "./transcript-steps";
import {
  DETAIL_INPUT_MAX,
  DETAIL_OUTPUT_MAX,
  DETAIL_TEXT_MAX,
  DETAIL_THINKING_MAX,
  type TranscriptStep,
} from "./types";

/** The chat steps one block of a transcript record makes, with the reply's id and tokens. */
export class DetailBlocks {
  /** A tool call's input: its `input` when that is an object, else {}. */
  static input(block: JsonObject): JsonObject {
    return PythonValue.isDict(block.input) ? block.input : {};
  }

  /** The reply's id and output tokens, which Claude Code writes on each block's record of a reply. */
  static reply(kind: unknown, message: JsonObject): JsonObject {
    const reply: JsonObject = {};
    const usage = PythonValue.isDict(message.usage) ? message.usage : {};
    if (kind === "assistant" && typeof message.id === "string") {
      reply.messageId = message.id;
      if (PythonValue.isInt(usage.output_tokens))
        reply.outputTokens = usage.output_tokens;
    }
    return reply;
  }

  /** The step one block makes, or null when it makes none. */
  static step(
    step: JsonObject,
    kind: string,
    block: JsonObject,
  ): TranscriptStep | null {
    if (
      block.type === "text" &&
      PythonText.strip(PythonValue.text(block.text))
    ) {
      const text = PythonText.strip(PythonValue.str(block.text));
      return {
        ...step,
        role: kind,
        text: ShortText.ends(text, DETAIL_TEXT_MAX),
      };
    }
    if (
      kind === "assistant" &&
      block.type === "thinking" &&
      PythonText.strip(PythonValue.text(block.thinking))
    ) {
      const text = PythonText.strip(PythonValue.str(block.thinking));
      return {
        ...step,
        role: "thinking",
        text: ShortText.short(text, DETAIL_THINKING_MAX),
      };
    }
    if (kind === "assistant" && block.type === "tool_use") {
      const name = PythonValue.text(block.name);
      // A question's input is what the chat draws as its card, so it is kept whole up to a message's size.
      const limit =
        name === "AskUserQuestion" ? DETAIL_TEXT_MAX : DETAIL_INPUT_MAX;
      return {
        ...step,
        role: "tool",
        tool: name,
        text: TranscriptSteps.toolSummary(block),
        toolUseId: PythonValue.text(block.id),
        input: ShortText.ends(
          PythonJson.indented(DetailBlocks.input(block)),
          limit,
        ),
      };
    }
    if (kind === "user" && block.type === "tool_result")
      return {
        ...step,
        role: "result",
        toolUseId: PythonValue.text(block.tool_use_id),
        text: ShortText.ends(
          TranscriptSteps.resultText(block.content),
          DETAIL_OUTPUT_MAX,
        ),
        isError: block.is_error === true,
      };
    return null;
  }
}
