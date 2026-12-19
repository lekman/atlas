// biome-ignore-all lint/nursery/noFloatingPromises: baseline in architecture.json
import "@atlas/ui/sidebar/fonts";
// The full page's styles, for its settings panel on the settings screen.
import "@atlas/ui/atlas.css";
import "./page.css";

import { Runtime } from "@atlas/runtime";
import { createRoot } from "react-dom/client";

import { App } from "./App";
import { config, withoutConnectors } from "./config";

const root = document.getElementById("sidebar");
if (root) {
  const runtime = Runtime.fromWindow(window);
  // Served by the Atlas server, the page has a runtime but no claude.ai
  // connectors, so the panels that need one are left out rather than shown
  // failing. The artifact, VS Code and a plain browser keep the full config.
  const pageConfig =
    runtime.present && !runtime.connectors
      ? withoutConnectors(config, (name) => runtime.hasConnector(name))
      : config;
  // The host decides whether this page is the sidebar or a details tab, so
  // it is asked first. Only VS Code has one, and it answers at once.
  runtime
    .host()
    .then((host) =>
      createRoot(root).render(
        <App runtime={runtime} host={host} config={pageConfig} />,
      ),
    );
}
