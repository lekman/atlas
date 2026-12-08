/**
 * `/api/hosts/network`: each host's network for Shields. A host reports
 * its own with POST, named by its tailnet node; GET lists every host.
 */
import { json, problem } from "./api-reply";
import { NetworkReport, type HostNetworkStore } from "./host-network";
import { callerAddress, type NodeNameLookup } from "./identity";

/** The most a network report may weigh: a few hundred jobs and ports fit well under it. */
const maximumReportBytes = 256 * 1024;

/** What the network route needs from the server. */
export interface NetworkRouteOptions {
  /** Each host's network. Leave out and the route answers 404. */
  hostNetwork?: HostNetworkStore;
  /** How a caller's address becomes a host name. */
  lookupNodeName: NodeNameLookup;
}

/** Records the calling host's report, named by its tailnet node. */
async function recordReport(
  request: Request,
  socketAddress: string | undefined,
  hostNetwork: HostNetworkStore,
  lookupNodeName: NodeNameLookup,
): Promise<Response> {
  // A JSON content type makes a cross-site form or script send a preflight,
  // which this server never answers, so another site cannot write a report
  // through a browser on the tailnet.
  const type = request.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json"))
    return problem(415, "send the report as application/json");
  const text = await request.text();
  if (text.length > maximumReportBytes)
    return problem(413, "the report is too large");
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return problem(400, "the report is not JSON");
  }
  const report = NetworkReport.safeParse(body);
  if (!report.success) return problem(400, "the report has another shape");
  const address = callerAddress(request, socketAddress);
  const host = address ? await lookupNodeName(address) : undefined;
  if (!host)
    return problem(400, "the calling device is not a known tailnet node");
  hostNetwork.record(host, report.data);
  return json({ host, recorded: true });
}

/** Answers the network route: list with GET, report with POST. */
export async function hostNetworkRoute(
  request: Request,
  socketAddress: string | undefined,
  { hostNetwork, lookupNodeName }: NetworkRouteOptions,
): Promise<Response> {
  if (!hostNetwork)
    return problem(404, "network reports are off on this server");
  if (request.method === "GET")
    return json({ hosts: await hostNetwork.list() });
  if (request.method === "POST")
    return recordReport(request, socketAddress, hostNetwork, lookupNodeName);
  return problem(405, "read with GET, report with POST");
}
