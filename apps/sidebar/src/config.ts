// biome-ignore-all lint/suspicious/noShadowRestrictedNames: baseline in architecture.json
/**
 * What the sidebar knows about the operator's clients and trackers, and
 * the rules that read it. The configuration is read from
 * `sidebar.config.json` at build time (see `vite.config.ts`), so client
 * names and ids live only in the built file, never in this repository.
 */
import type { SidebarConfig } from "./sidebar-config/types";

export type {
  CalendarConfig,
  ConnectedCalendar,
  HostFilter,
  InboxConfig,
  MondayBoard,
  SidebarClient,
  SidebarConfig,
  SidebarTracker,
} from "./sidebar-config/types";

declare const __SIDEBAR_CONFIG__: SidebarConfig;

/** The configuration this build was made with. */
export const config: SidebarConfig = __SIDEBAR_CONFIG__;

/** The CSS colour for a client, or the colour for clients without a slot. */
export function clientColour(
  key: string,
  from: SidebarConfig = config,
): string {
  const slot = from.clients.find((c) => c.key === key)?.slot;
  return slot && slot >= 1 && slot <= 5
    ? `var(--client-${slot})`
    : "var(--client-other)";
}

/**
 * The config for a page without claude.ai connectors, as the one the
 * Atlas server serves: trackers read through a connector (Monday, GitHub),
 * the connector calendars and the phone inbox are left out, so their
 * panels do not show. Trackers the Mac's sync fills, such as Jira, stay,
 * and so do the panels of a connector the page `has`. The link to the live
 * view is left out, because that page is the live view.
 */
export function withoutConnectors(
  from: SidebarConfig,
  has: (connector: string) => boolean = () => false,
): SidebarConfig {
  const { inbox: _inbox, liveView: _liveView, calendar, ...rest } = from;
  const result: SidebarConfig = {
    ...rest,
    trackers: from.trackers.filter(
      (t) => (!t.monday || has("monday.com")) && (!t.github || has("GitHub")),
    ),
  };
  if (calendar) {
    const { google: _google, outlook, ...feeds } = calendar;
    const kept = outlook && has("Microsoft 365") ? { outlook } : {};
    result.calendar = { ...feeds, ...kept };
  }
  return result;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The client an ask from Commander or a worker belongs to: the worker's
 * name, the question and its context matched against each client's
 * keywords, then against each client's own name and key. Null when none
 * matches.
 */
export function askClient(
  item: {
    worker?: string;
    ask?: string;
    detail?: string;
    reason?: string;
    title?: string;
  },
  from: SidebarConfig = config,
): string | null {
  const text = [item.worker, item.ask, item.detail, item.reason, item.title]
    .filter(Boolean)
    .join(" ");
  const byKeyword = classify(text, null, from);
  if (byKeyword) return byKeyword;
  for (const client of from.clients) {
    const names = [client.name, client.key].filter(Boolean).map(escape);
    if (new RegExp(`\\b(${names.join("|")})\\b`, "i").test(text))
      return client.key;
  }
  return null;
}

/**
 * The client a piece of text names, by the clients' keywords in config
 * order, or the fallback.
 */
export function classify(
  text: string,
  fallback: string | null,
  from: SidebarConfig = config,
): string | null {
  for (const client of from.clients) {
    const words = client.keywords ?? [];
    if (!words.length) continue;
    const pattern = new RegExp(`\\b(${words.map(escape).join("|")})\\b`, "i");
    if (pattern.test(text)) return client.key;
  }
  return fallback;
}
