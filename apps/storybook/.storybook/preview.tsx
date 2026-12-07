import { worldIds, worlds } from "@atlas/worlds";
import type { Preview } from "@storybook/react-vite";
import { configure } from "storybook/test";

// Served from this Storybook, not from Google: it is published publicly, and
// a font request would send every visitor's IP address to a third party.
import "@atlas/ui/fonts";
import "@atlas/ui/sidebar/fonts";
import "@atlas/ui/console/fonts";
import "@atlas/ui/atlas.css";

// A story's findBy waits up to five seconds: the console's stories fetch
// from a fake host, and under the full suite's load one second is not always enough.
configure({ asyncUtilTimeout: 5000 });

/**
 * Forgets every choice an earlier story kept in this browser, so each story
 * starts on a fresh device. The story tests run every story file on one
 * origin, so storage is shared between files. Without this, the scope the
 * Scope Panel story picks narrows any console story that runs after it to
 * Kestrel Freight, and Radar and Agents then miss what they look for. Every
 * key Atlas keeps starts with "atlas"; Storybook's own keys are left alone.
 */
function forgetAtlasStorage() {
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      // Reading the storage itself throws where it is blocked, so it sits inside the `try`.
      const storage = globalThis[name];
      const keys = Array.from({ length: storage.length }, (_, i) =>
        storage.key(i),
      );
      for (const key of keys)
        if (key?.startsWith("atlas")) storage.removeItem(key);
    } catch {
      // Storage is blocked here, so no earlier story could keep anything.
    }
  }
}

const preview: Preview = {
  beforeEach: forgetAtlasStorage,
  globalTypes: {
    world: {
      description: "The world components are shown in",
      toolbar: {
        title: "World",
        icon: "globe",
        items: worldIds.map((id) => ({ value: id, title: worlds[id].name })),
        dynamicTitle: true,
      },
    },
    lighting: {
      description:
        "Day, or the world's night mode where it has one; light or dark for the sidebar",
      toolbar: {
        title: "Lighting",
        icon: "sun",
        items: [
          { value: "day", title: "Day", icon: "sun" },
          { value: "night", title: "Night", icon: "moon" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { world: "astronomer", lighting: "day" },
  decorators: [
    (Story) => (
      <>
        <style>
          {"html, body, #storybook-root { height: 100%; margin: 0; }"}
        </style>
        <Story />
      </>
    ),
  ],
  parameters: {
    // Real devices rather than "small mobile" and "large mobile": the ones
    // Atlas is opened on.
    viewport: {
      options: {
        // The iPhone Duo's sizes are estimates. Apple had not published
        // point sizes when these were set; they are the rumoured panel
        // resolutions (outer 1422 x 2088, inner 2713 x 1920 pixels) at the
        // usual iPhone scale of 3. Replace them with Apple's figures.
        iphoneDuoFolded: {
          name: "iPhone Duo, folded",
          styles: { width: "474px", height: "696px" },
          type: "mobile",
        },
        iphoneDuoUnfolded: {
          name: "iPhone Duo, unfolded",
          styles: { width: "904px", height: "640px" },
          type: "tablet",
        },
        iphone15: {
          name: "iPhone 15",
          styles: { width: "393px", height: "852px" },
          type: "mobile",
        },
        // The Claude desktop sidebar on a MacBook Air: a pane beside the
        // sessions, the full height of the window.
        laptopSidebar: {
          name: "Laptop, Claude sidebar",
          styles: { width: "420px", height: "956px" },
          type: "mobile",
        },
        laptopFullPage: {
          name: "Laptop, full page",
          styles: { width: "1470px", height: "956px" },
          type: "desktop",
        },
        studioDisplay: {
          name: "Studio Display, 2560",
          styles: { width: "2560px", height: "1440px" },
          type: "desktop",
        },
      },
    },
    backgrounds: { disable: true },
    // An accessibility finding fails the test rather than being noted. Held
    // to the WCAG 2.2 AA rules; axe's best-practice rules assume a whole page
    // and misfire on a component shown alone.
    a11y: {
      test: "error",
      options: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      },
    },
  },
};

export default preview;
