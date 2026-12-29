import { describe, expect, test } from "bun:test";

import { createQuestionService } from "./agent-questions";
import { openDatabase } from "./database";
import type {
  QuestionService,
  QuestionServiceOptions,
} from "./question-service-types";

describe("question service types", () => {
  test("a service built from the options has every method the type names", () => {
    const options: QuestionServiceOptions = {
      database: openDatabase(":memory:"),
      record: () => undefined,
    };
    const service: QuestionService = createQuestionService(options);
    for (const method of [
      "ask",
      "answer",
      "close",
      "get",
      "list",
      "deliver",
      "start",
      "stop",
    ])
      expect(typeof service[method as keyof QuestionService]).toBe("function");
  });
});
