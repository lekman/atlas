import { MarkdownScan } from "../core/markdown-scan";
import { PythonText } from "../core/python-text";
import { DashboardLines } from "./dashboard-lines";
import { PythonUrl } from "./python-url";

const PRIORITY: [string, string][] = [
  ["🔴", "high"],
  ["🟡", "medium"],
  ["⚪", "low"],
  ["🟢", "low"],
];
const FLAGS: [string, string][] = [
  ["🚧", "blocked"],
  ["🔄", "active"],
  ["🧾", "admin"],
  ["💰", "cost"],
  ["⚠️", "attention"],
  ["⚠", "attention"],
];
const KEY = /^[A-Z][A-Z0-9]+-\d+$/;
const TIME = /📅\s*(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/;
const ITEM = /^\s*- \[( |x|X)\]\s+(.*)$/s;

/** Where the parser is in Dashboard.md. */
interface Place {
  band: string | null;
  day: string | null;
  customer: string | null;
}

/** sync_tasks.py's `parse`: Dashboard.md's Focus section as the page's items. */
export class DashboardParse {
  /**
   * Each open item (and each item done today) in the page's shape.
   * `headings` maps a client heading, in lower case, to its customer key.
   */
  static parse(
    markdown: string,
    today: string,
    headings: Record<string, string>,
  ): Record<string, unknown>[] {
    const items: Record<string, unknown>[] = [];
    const place: Place = { band: null, day: null, customer: null };
    let started = false;
    for (const raw of PythonText.splitLines(markdown)) {
      const line = DashboardLines.content(raw);
      if (raw.startsWith("## ") && started) break;
      if (/^\[!note\]-\s*Tomorrow/.test(line)) place.band = "tomorrow";
      else if (/^\[!note\]-\s*Future/.test(line)) place.band = "future";
      else if (/^###\s+(.*)$/s.test(line)) {
        started = true;
        DashboardParse.dayHeading(
          place,
          PythonText.strip(line.replace(/^###\s+/, "")),
          today,
        );
      } else if (!started) continue;
      else {
        const client = MarkdownScan.heading4(line);
        if (client !== null) {
          const name = DashboardLines.stripMarkdown(client).toLowerCase();
          place.customer = Object.hasOwn(headings, name)
            ? (headings[name] ?? "other")
            : "other";
          continue;
        }
        const item = DashboardParse.item(line, place, items.length + 1);
        if (item) items.push(item);
      }
    }
    return items;
  }

  private static dayHeading(place: Place, title: string, today: string): void {
    if (place.band === null) place.band = "today";
    if (title.toLowerCase().startsWith("unscheduled")) {
      place.band = "unscheduled";
      place.day = null;
    } else place.day = DashboardLines.dayOf(title, today);
    place.customer = null;
  }

  private static item(
    line: string,
    place: Place,
    order: number,
  ): Record<string, unknown> | null {
    const found = ITEM.exec(line);
    if (!found) return null;
    const done = (found[1] ?? "").toLowerCase() === "x";
    const rest = found[2] ?? "";
    if (done && place.band !== "today") return null;
    const links = DashboardLines.links(rest);
    const ticket = links.find(([label]) => KEY.test(PythonText.strip(label)));
    const key = ticket ? PythonText.strip(ticket[0]) : null;
    const target = ticket ? PythonText.strip(ticket[1]) : "";
    const bold = /\*\*(.+?)\*\*/s.exec(rest);
    const head = bold ? rest.slice(0, bold.index) : PythonText.cut(rest, 40);
    const details = links.find(
      ([label, to]) =>
        PythonText.strip(label).toLowerCase() === "details" &&
        !/^https?:/.test(to),
    );
    const time = TIME.exec(rest);
    return {
      customer: place.customer || "other",
      band: place.band,
      day: place.day,
      title: DashboardParse.title(rest, bold?.[1], key),
      done,
      priority: PRIORITY.find(([mark]) => head.includes(mark))?.[1] ?? null,
      flags: [
        ...new Set(
          FLAGS.filter(([mark]) => head.includes(mark)).map(([, flag]) => flag),
        ),
      ].sort(),
      key,
      link: ticket && target.startsWith("https://") ? target : null,
      meeting: time ? { start: time[1], end: time[2] } : null,
      order,
      ref: DashboardLines.lineRef(line),
      details: details ? PythonUrl.unquote(PythonText.strip(details[1])) : null,
    };
  }

  private static title(
    rest: string,
    bold: string | undefined,
    key: string | null,
  ): string {
    let title = DashboardLines.stripMarkdown(
      bold ?? rest.split(/ — | · /)[0] ?? "",
    );
    if (key && title.startsWith(key))
      title = PythonText.strip(title.slice(key.length));
    title = PythonText.strip(PythonText.stripOf(title, ".", "end"));
    if (PythonText.length(title) > 180)
      title = `${PythonText.stripEnd(PythonText.cut(title, 177))}…`;
    return title;
  }
}
