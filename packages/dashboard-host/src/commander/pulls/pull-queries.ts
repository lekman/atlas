import { PythonValues } from "../python-values";
import { PullRequests } from "./pull-requests";

/** The `gh api graphql` arguments `task_prs` sends, and the pull requests in the answer. */
export class PullQueries {
  /** One pull request by its ref, from `PullRequests.REF`'s match: owner, repository, number. */
  static one(match: RegExpExecArray): string[] {
    const query = `query($o:String!,$r:String!,$n:Int!){repository(owner:$o,name:$r){pullRequest(number:$n){${PullRequests.FIELDS}}}}`;
    return [
      "-f",
      `query=${query}`,
      "-f",
      `o=${match[1]}`,
      "-f",
      `r=${match[2]}`,
      "-F",
      `n=${match[3]}`,
    ];
  }

  /** The 20 pull requests that name a tracker key in an organisation, newest first. */
  static search(key: string, organisation: string): string[] {
    const query = `query($q:String!){search(query:$q,type:ISSUE,first:20){nodes{... on PullRequest{${PullRequests.FIELDS}}}}}`;
    const search = `"${key}" org:${organisation} is:pr sort:updated-desc`;
    return ["-f", `query=${query}`, "-f", `q=${search}`];
  }

  /** The answer's pull request nodes: the one pull request, or the search's nodes. */
  static nodes(data: unknown, one: boolean): unknown[] {
    if (one)
      return [
        PythonValues.get(
          PythonValues.either(PythonValues.get(data, "repository"), {}),
          "pullRequest",
        ),
      ];
    return PythonValues.items(
      PythonValues.get(
        PythonValues.either(PythonValues.get(data, "search"), {}),
        "nodes",
      ),
    );
  }
}
