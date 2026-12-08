import type { StorybookConfig } from "@storybook/react-vite";

import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Resolve addon package paths absolutely. In a Bun workspace the packages
// hoist to the repository root node_modules, where Storybook's relative
// resolution can miss them.
function getAbsolutePath(value: string) {
  return dirname(fileURLToPath(import.meta.resolve(`${value}/package.json`)));
}

const configuration: StorybookConfig = {
  addons: [
    getAbsolutePath("@storybook/addon-docs"),
    getAbsolutePath("@storybook/addon-a11y"),
    getAbsolutePath("@storybook/addon-vitest"),
  ],
  framework: getAbsolutePath("@storybook/react-vite"),
  // Storybook reports usage to its makers unless told not to. A tool built
  // for privacy sends nothing it does not need to.
  //
  // The dev server answers only on loopback names unless told otherwise.
  // STORYBOOK_ALLOWED_HOSTS (comma-separated) adds the names a proxy in
  // front of it uses, such as a private network's host name, so this
  // public file names no machine.
  core: {
    disableTelemetry: true,
    ...(process.env.STORYBOOK_ALLOWED_HOSTS
      ? {
          allowedHosts: process.env.STORYBOOK_ALLOWED_HOSTS.split(",")
            .map((host) => host.trim())
            .filter(Boolean),
        }
      : {}),
  },
  // The stories live beside their components in the shared UI library, and
  // beside the console's own parts in the sidebar app. This app only
  // configures, tests and publishes them.
  stories: [
    "../../../packages/ui/src/**/*.mdx",
    "../../../packages/ui/src/**/*.stories.@(ts|tsx)",
    "../../../packages/*/views/**/*.stories.@(ts|tsx)",
    "../../sidebar/src/**/*.stories.@(ts|tsx)",
  ],
  // Sidebar order, set rather than left alphabetical.
  //
  // Pages first, because the question anybody opening this asks is what
  // Atlas looks like on the screen they use. Then the sidebar's design
  // system: its foundations, then its parts. Then the worlds, in release
  // order: the first release, then the rest in the order they were
  // designed. The building blocks come last: they matter when building a
  // view, not when judging one.
  //
  // A name not listed here falls to the bottom alphabetically, so a new
  // section appears rather than hides.
  //
  // Storybook 11 reads the order from here. It ignores the preview's
  // `options.storySort`: a build with the order there listed Components
  // before Pages.
  storySorts: [
    {
      order: [
        "Introduction",
        "Pages",
        ["Atlas", "Console", "Day Plan", "Sidebar"],
        "Sidebar",
        [
          "Foundations",
          ["Colours", "Icons"],
          "Frame",
          [
            "Header",
            "Next Up",
            "Client Pill",
            "Tabs",
            "Panel",
            "Note",
            "Action Menu",
          ],
          "Worklist",
          ["Worklist", "Waiting On You"],
          "Details",
          ["Details View", "Pull Requests"],
          "Commander",
          ["Item Actions", "Request Line"],
          "Planning",
          ["Triage", "Assess Form"],
          "Calendar",
          ["Agenda"],
          "Trackers",
          ["Release Status", "Monday List", "Jira List", "GitHub List"],
          "Hosts",
          ["Hosts Panel", "Host Card"],
        ],
        "Worlds",
        ["Astronomer", "Mariner", "Woodsman", "Gardener", "Samurai", "Doctor"],
        "Components",
        [
          "Console",
          [
            "Top Bar",
            "Section Rail",
            "Missions List",
            "Task Row",
            "Move Sheet",
            "Task Summary",
          ],
          "Atlas Shell",
          "World Canvas",
          "Needs You List",
          "Inspector",
          "Log Panel",
          "HUD Readout",
          "Day List",
          "Details Reader",
          "Effort and Value Picker",
          "Import Report",
        ],
      ],
    },
  ],
  viteFinal: (viteConfig, { configType }) => {
    // Relative asset URLs in the production build, so the static site works
    // when GitHub Pages serves it under the repository's subpath.
    if (configType === "PRODUCTION") viteConfig.base = "./";
    // The sidebar's modules read the configuration its build writes in.
    // Its stories pass their own invented configuration; this empty one
    // only lets those modules load.
    viteConfig.define = {
      ...viteConfig.define,
      __SIDEBAR_CONFIG__: JSON.stringify({ clients: [], trackers: [] }),
    };
    return viteConfig;
  },
};

export default configuration;
