import "@atlas/ui/console/fonts";

import { Runtime } from "@atlas/runtime";
import {
  PullRequestCards,
  PullRequestFinders,
} from "@atlas/ui/console/pull-requests";
import { ThreeScene, WebGlPipeline } from "@atlas/starmap-three";
import {
  type PlanetDesign,
  StarMapCarriers,
  StarMapCompanies,
  StarMapDesigns,
  StarMapScenes,
} from "@atlas/starmap-ui";
import { createRoot } from "react-dom/client";

import { config, withoutConnectors } from "../config";
import { PlanetChoices } from "./planets";
import { ConsoleApp } from "./ConsoleApp";
import { EditorFrame } from "./editor-frame";

const root = document.getElementById("console");
if (root) {
  EditorFrame.start(window);
  const runtime = Runtime.fromWindow(window);
  // As the sidebar does: served by the Atlas server, the page has a runtime
  // but no claude.ai connectors, so panels that need one are left out.
  const pageConfig =
    runtime.present && !runtime.connectors ? withoutConnectors(config) : config;
  // The Map draws with three.js; a canvas without WebGL draws nothing.
  const scenes = (canvas: HTMLCanvasElement) => {
    try {
      return new ThreeScene(
        (world, camera) => new WebGlPipeline(canvas, world, camera),
      );
    } catch (error) {
      console.warn("The Map cannot draw on this canvas", error);
      return null;
    }
  };
  // Pull request cards come from the Atlas server through the dashboard host.
  const pullRequests = PullRequestFinders.cached((reference) =>
    runtime.call(
      "host:dashboard",
      "pull_request",
      { reference },
      { cache: false },
    ),
  );
  // Planet designs the private config fixes, by client key and planet title.
  const designs = PlanetChoices.of(pageConfig) as Record<string, PlanetDesign>;
  createRoot(root).render(
    <StarMapScenes.Provider value={scenes}>
      <StarMapDesigns.Provider value={designs}>
        <StarMapCompanies.Provider value={PlanetChoices.companies(pageConfig)}>
          <StarMapCarriers.Provider value={PlanetChoices.carriers(pageConfig)}>
            <PullRequestCards.Provider value={pullRequests}>
              <ConsoleApp runtime={runtime} config={pageConfig} />
            </PullRequestCards.Provider>
          </StarMapCarriers.Provider>
        </StarMapCompanies.Provider>
      </StarMapDesigns.Provider>
    </StarMapScenes.Provider>,
  );
}
