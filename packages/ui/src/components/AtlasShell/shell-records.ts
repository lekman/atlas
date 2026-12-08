import {
  findRecord,
  type AtlasEvent,
  type Dataset,
  type DetailsDocument,
  type ItemLogEntry,
  type Question,
} from "@atlas/core";
import { workstreamTerm, type World } from "@atlas/worlds";

import { recordLogLines } from "../../recordLog";
import type { LogEntry } from "../../useAtlasMap";
import type { LogSubject } from "../LogPanel";
import { ShellLabels } from "./shell-labels";

/** What the log reads about the selected record. */
interface SubjectInput {
  world: World;
  dataset: Dataset;
  selected: string | null;
  entries: readonly LogEntry[];
  /** The selected item's log from the task database, once read. */
  itemLog?: readonly ItemLogEntry[];
}

/** The records the shell works with: the selected one, its document and its log. */
export class ShellRecords {
  /** The selected record's id when it is a backlog item, otherwise null. */
  static itemId(dataset: Dataset, selected: string | null): string | null {
    const record = selected ? findRecord(dataset, selected) : null;
    return record?.kind === "item" ? record.record.id : null;
  }

  /** The details document the selected item names, if it was imported. */
  static document(
    dataset: Dataset,
    selected: string | null,
    documents: readonly DetailsDocument[] | undefined,
  ): DetailsDocument | undefined {
    const item = dataset.items.find((candidate) => candidate.id === selected);
    return item?.detailsId
      ? documents?.find((candidate) => candidate.id === item.detailsId)
      : undefined;
  }

  /** A question is flown to with the work it holds up, so both are in view. */
  static focusWith(dataset: Dataset, focus: string | null): string[] {
    const question = dataset.questions.find(
      (candidate) => candidate.id === focus,
    );
    return question ? [question.blocks] : [];
  }

  /** The event Answer fires for a question: it is answered, and the answer is a decision. */
  static answered(question: Question): AtlasEvent {
    return {
      type: "question-answered",
      questionId: question.id,
      answer: "Answered in Atlas",
      decision: {
        id: `answered-${question.id}`,
        clientId: question.clientId,
        title: question.title.replace(/\?$/, ""),
        decides: question.blocks,
        state: "made",
        classification: question.classification,
        boundary: question.boundary,
      },
    };
  }

  /** The log's subject: the selected record's name, kind and log lines. */
  static subject(input: SubjectInput): LogSubject | null {
    const { world, dataset, selected } = input;
    const found = selected ? findRecord(dataset, selected) : null;
    if (!found) return null;
    const { record } = found;
    return {
      name: "title" in record ? record.title : record.name,
      kind: ShellLabels.kind(
        world,
        found.kind,
        workstreamTerm(
          world.vocabulary,
          dataset,
          "clientId" in record ? record.clientId : "",
        ),
      ),
      lines: recordLogLines({
        world,
        dataset,
        recordId: record.id,
        entries: input.entries,
        ...(input.itemLog ? { itemLog: input.itemLog } : {}),
      }),
    };
  }
}
