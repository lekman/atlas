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

  /**
   * How often to ask, in milliseconds. The Atlas server answers at no cost
   * but can fail for a moment, so there the name comes back as soon as the
   * issues do.
   */
  static meEvery(claudeConnectors: boolean): number {
    return (claudeConnectors ? 60 : 5) * 60_000;
  }
}
