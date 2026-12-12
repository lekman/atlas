/** A pull request node as GitHub answers the card's query, in an invented repository. */
export const node = {
  number: 12,
  title: "Count the yard by hand once a night",
  url: "https://github.com/halcyon-labs/yard-api/pull/12",
  state: "OPEN",
  isDraft: false,
  author: { login: "yard-bot" },
  reviewRequests: { nodes: [{ requestedReviewer: { login: "yard-bot" } }] },
  latestReviews: { nodes: [] },
  commits: { nodes: [] },
};
