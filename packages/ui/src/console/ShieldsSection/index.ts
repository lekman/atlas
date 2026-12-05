/**
 * The Shields section's parts: the list of hosts, integrations and the
 * relay, a row's detail, and the rules that judge each one's state.
 */
export {
  HostLineChart,
  pointTime,
  pointValue,
  type HostLineChartProps,
} from "../HostLineChart";
export { ShieldDetail, type ShieldDetailProps } from "../ShieldDetail";
export { shieldRows, ShieldsList, type ShieldsListProps } from "../ShieldsList";
export {
  hostState,
  hostSummary,
  integrationRow,
  integrationState,
  relayRow,
  shieldAlerts,
  shieldStateNames,
  SYNC_ALERT_MS,
  SYNC_WARN_MS,
  type IntegrationInput,
  type ShieldRow,
  type ShieldState,
} from "../shields";
export {
  isHostNetworkDoc,
  networkFor,
  type HostNetwork,
  type HostNetworkDoc,
  type NetworkReport,
  type TailscaleDevice,
} from "../network";
