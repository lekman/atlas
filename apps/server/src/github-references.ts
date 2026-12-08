/**
 * GitHub addresses: the key a repository and number are compared by, and
 * the issue and pull request addresses Atlas reads and builds.
 */
import { RepositoryName } from "./github-contract";

/** A GitHub issue or pull request, by repository and number. */
export interface GithubReference {
  /** `owner/name`, in lower case. */
  repository: string;
  number: number;
}

/** The key a repository and number are compared by: lower case, `owner/name#number`. */
export function referenceKey(repository: string, number: number): string {
  return `${repository.toLowerCase()}#${number}`;
}

/**
 * The repository and number in a GitHub issue or pull request address,
 * `https://github.com/owner/name/issues/7` or `.../pull/12`. Anything else,
 * including another host, gives nothing.
 */
export function parseGithubUrl(url: string): GithubReference | undefined {
  let address: URL;
  try {
    address = new URL(url);
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved as it was; the next commit removes the catch
  } catch {
    return undefined;
  }
  if (address.protocol !== "https:") return undefined;
  if (
    address.hostname !== "github.com" &&
    address.hostname !== "www.github.com"
  )
    return undefined;
  const parts = address.pathname.split("/").filter(Boolean);
  const [owner, name, kind, number] = parts;
  if (parts.length !== 4 || !owner || !name || !number) return undefined;
  if (kind !== "issues" && kind !== "pull") return undefined;
  if (!/^[1-9][0-9]{0,9}$/.test(number)) return undefined;
  const repository = `${owner}/${name}`;
  if (!RepositoryName.safeParse(repository).success) return undefined;
  return { repository: repository.toLowerCase(), number: Number(number) };
}

/** An issue's address. The contract builds every address from the repository and number; so does Atlas. */
export function issueUrl(repository: string, number: number): string {
  return `https://github.com/${repository}/issues/${number}`;
}

/** A pull request's address, built the same way. */
export function pullRequestUrl(repository: string, number: number): string {
  return `https://github.com/${repository}/pull/${number}`;
}
