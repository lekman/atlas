/**
 * The Shields section's parts: the list of hosts, integrations and the
 * relay, a row's detail, and the rules that judge each one's state.
 */
export {
  HostLineChart,
  type HostLineChartProps,
  pointTime,
  pointValue,
} from "../HostLineChart";
export {
  type HostNetwork,
  type HostNetworkDoc,
  isHostNetworkDoc,
  type NetworkReport,
  networkFor,
  type TailscaleDevice,
} from "../network";
export { ShieldDetail, type ShieldDetailProps } from "../ShieldDetail";
export { ShieldsList, type ShieldsListProps, shieldRows } from "../ShieldsList";
export {
  hostState,
  hostSummary,
  type IntegrationInput,
  integrationRow,
  integrationState,
  relayRow,
  type ShieldRow,
  type ShieldState,
  SYNC_ALERT_MS,
  SYNC_WARN_MS,
  shieldAlerts,
  shieldStateNames,
} from "../shields";
