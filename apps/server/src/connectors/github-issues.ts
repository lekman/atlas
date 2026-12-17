import { z } from "zod/v4";

/** The arguments of `list_issues` that Atlas reads. A name that could change the search is refused. */
const Arguments = z.object({
  owner: z.string().regex(/^[\w-]+$/),
  repo: z.string().regex(/^[\w.-]+$/),
  perPage: z.number().int().min(1).max(100).default(30),
});

const Answer = z.object({
  total_count: z.number(),
  items: z.array(
    z.object({
      number: z.number(),
      title: z.string(),
      updated_at: z.string(),
      labels: z.array(z.object({ name: z.string() })),
      assignees: z.array(z.object({ login: z.string() })).nullish(),
    }),
  ),
});

/** A repository's open issues, in the shape of the claude.ai connector's `list_issues`. */
export class GithubIssues {
  /**
   * The search for a page's arguments, newest change first, or undefined
   * when they name no repository. It is a search because that leaves pull
   * requests out and counts every issue.
   */
  static path(args: Record<string, unknown>): string | undefined {
    const parsed = Arguments.safeParse(args);
    if (!parsed.success) return undefined;
    const { owner, repo, perPage } = parsed.data;
    const query = new URLSearchParams({
      q: `repo:${owner}/${repo} is:issue is:open`,
      sort: "updated",
      order: "desc",
      per_page: String(perPage),
    });
    return `/search/issues?${query}`;
  }

  /** The connector's answer, or undefined when GitHub sent something else. */
  static answer(json: unknown) {
    const parsed = Answer.safeParse(json);
    if (!parsed.success) return undefined;
    const { total_count: totalCount, items } = parsed.data;
    return {
      issues: items.map(({ labels, assignees, ...issue }) => ({
        ...issue,
        labels: labels.map(({ name }) => name),
        assignees: (assignees ?? []).map(({ login }) => login),
      })),
      pageInfo: { hasNextPage: totalCount > items.length },
      totalCount,
    };
  }
}
