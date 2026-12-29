// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * The web app: the full Atlas view on the server's data, kept current by
 * the event stream. Served by the Atlas server from the same origin, so it
 * needs no address or key of its own. When the task database changes, the
 * server says so on the stream and the page loads the dataset again.
 */
import "@atlas/ui/fonts";
import "@atlas/ui/atlas.css";

import type { Dataset } from "@atlas/core";
import { AtlasShell } from "@atlas/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { loadItemLog, loadRecentEvents, loadSnapshot } from "./live";
import { createLiveLink } from "./live-link";

/** The item log loader the view calls, one function for the page's life. */
const itemLog = (itemId: string) => loadItemLog(itemId);

const root = createRoot(document.getElementById("atlas")!);

function message(text: string) {
  root.render(
    <main className="atlas-page-message">
      <p>{text}</p>
    </main>,
  );
}

loadSnapshot()
  .then(async ({ dataset, sequence }) => {
    // The log starts with what happened before the page opened. Without
    // them the page still works, with a log that fills as events arrive.
    const pastEvents = await loadRecentEvents(sequence).catch(
      (error: unknown) => {
        console.warn("the earlier events did not load", error);
        return [];
      },
    );
    if (dataset.clients.length === 0) {
      message("Atlas has no records yet.");
      return;
    }
    const show = (current: Dataset) =>
      root.render(
        <StrictMode>
          <AtlasShell
            dataset={current}
            // The first release's two worlds, chosen in the settings. Astronomer
            // opens first; a world the reader picked comes back after a reload.
            worlds={["astronomer", "mariner"]}
            controls={["sound", "settings"]}
            initialMode="full"
            remember
            subscribe={link.subscribe}
            onEvent={link.report}
            pastEvents={pastEvents}
            loadItemLog={itemLog}
          />
        </StrictMode>,
      );
    // The task database changed: load the dataset again. AtlasShell resets
    // its scene when the dataset it is given changes.
    let latest = 0;
    const reload = () => {
      // Two overlay changes can have the same event sequence.
      const request = ++latest;
      loadSnapshot()
        .then((snapshot) => {
          if (request !== latest) return;
          const current = link.catchUp(snapshot);
          if (current) show(current);
        })
        .catch(() => console.warn("the dataset did not reload"));
    };
    // A new build after a deploy: reload, after a moment so the server is
    // fully up. Preferences such as sound come back from the browser.
    const link = createLiveLink(sequence, undefined, undefined, reload, () =>
      window.setTimeout(() => window.location.reload(), 1500),
    );
    show(dataset);
  })
  .catch(() =>
    message("Atlas could not reach its server. Reload to try again."),
  );
