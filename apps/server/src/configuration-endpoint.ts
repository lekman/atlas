/** An HTTP endpoint and the command that prints its token. */
export interface EndpointConfiguration {
  url: string;
  tokenCommand: string;
}

/**
 * Reads an endpoint from two variables, its address and its token command.
 * Both unset is `undefined`; one without the other, or an address that is
 * not a whole http or https URL, throws. The scheme may be in any case.
 */
export function readEndpoint(
  environment: Record<string, string | undefined>,
  urlName: string,
  tokenName: string,
): EndpointConfiguration | undefined {
  const url = environment[urlName]?.trim();
  const tokenCommand = environment[tokenName]?.trim();
  if (!url && !tokenCommand) return undefined;
  if (!url || !tokenCommand)
    throw new Error(`${urlName} and ${tokenName} are set together`);
  const protocol = URL.canParse(url) ? new URL(url).protocol : undefined;
  if (protocol !== "http:" && protocol !== "https:")
    throw new Error(`${urlName} must be an http or https address`);
  return { url, tokenCommand };
}
