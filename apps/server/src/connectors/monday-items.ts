import { z } from "zod/v4";

/** The arguments of `get_board_items_page`, as the pages send them. */
const Arguments = z.object({
  boardId: z.union([z.string(), z.number()]).transform(String),
  limit: z.number().int().min(1).max(500).default(100),
  columnIds: z.array(z.string()).optional(),
  filters: z
    .array(
      z.object({
        columnId: z.string(),
        compareValue: z.unknown(),
        operator: z.string().optional(),
      }),
    )
    .default([]),
});

const Answer = z.object({
  data: z.object({
    boards: z.array(
      z.object({
        items_page: z.object({
          cursor: z.string().nullish(),
          items: z.array(
            z.looseObject({
              column_values: z.array(
                z.object({ id: z.string(), text: z.string().nullish() }),
              ),
            }),
          ),
        }),
      }),
    ),
  }),
});

const QUERY = `query ($board: [ID!], $limit: Int!, $rules: [ItemsQueryRule!], $columns: [String!]) {
  boards(ids: $board) {
    items_page(limit: $limit, query_params: { rules: $rules }) {
      cursor
      items { id name url updated_at group { title } column_values(ids: $columns) { id text } }
    }
  }
}`;

/** Monday's items in the shapes of its claude.ai connector, so the pages read both the same way. */
export class MondayItems {
  /** The GraphQL request for a page's arguments, or undefined when they are not a board's. */
  static request(args: Record<string, unknown>) {
    const parsed = Arguments.safeParse(args);
    if (!parsed.success) return undefined;
    const { boardId, limit, columnIds, filters } = parsed.data;
    return {
      query: QUERY,
      variables: {
        board: [boardId],
        limit,
        columns: columnIds ?? null,
        rules: filters.map((filter) => ({
          column_id: filter.columnId,
          compare_value: filter.compareValue,
          operator: filter.operator,
        })),
      },
    };
  }

  /** The connector's answer, or undefined when Monday sent something else. An unknown board has no items. */
  static answer(json: unknown) {
    const parsed = Answer.safeParse(json);
    if (!parsed.success) return undefined;
    const page = parsed.data.data.boards[0]?.items_page;
    return {
      items: (page?.items ?? []).map((item) => ({
        ...item,
        column_values: Object.fromEntries(
          item.column_values.map(({ id, text }) => [id, text ?? null]),
        ),
      })),
      pagination: { has_more: Boolean(page?.cursor) },
    };
  }
}
