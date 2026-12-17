/** The arguments of the GitHub connector's calls that depend on who answers them. */
export class GithubCalls {
  /**
   * `get_me` takes none on claude.ai. The Atlas server has a sign-in for
   * each account, so there the repository's owner says which one is meant.
   */
  static me(
    claudeConnectors: boolean,
    repository: { owner: string },
  ): { owner: string } | null {
    return claudeConnectors ? null : { owner: repository.owner };
  }
}
