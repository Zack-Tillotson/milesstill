import type { MetadataRoute } from "next";

// The site is a static export, so the manifest is built once, at build time.
export const dynamic = "force-static";

// The brand's ink (docs/brand/tokens.json). The window chrome and the splash screen are ink, like the front page and the icon.
const INK = "#12161A";

// The web app manifest (HLD section 7.4). The installed app opens on Training, and the shell sends a signed-out visitor to
// sign-in. Everything under "/" is in scope, so the front page, sign-in and invitation links open inside the app window.
// The icons are rendered from docs/brand/logo/icon-mi-ink.svg by scripts/build-app-icons.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app/",
    name: "Miles Still",
    short_name: "Miles Still",
    description: "We keep track. You keep going. A record of the ordinary miles, and how they felt.",
    lang: "en",
    dir: "ltr",
    start_url: "/app/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait-primary",
    background_color: INK,
    theme_color: INK,
    categories: ["health", "fitness", "sports"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // The athlete's three main places. A coach or admin who opens one sees the "not available" page for their role.
    shortcuts: [
      { name: "Training", short_name: "Training", description: "This week's workouts and your progress", url: "/app/" },
      { name: "Check-in", short_name: "Check-in", description: "How you feel, and a note for your coach", url: "/app/check-in/" },
      { name: "Messages", short_name: "Messages", description: "Your conversation with your coach", url: "/app/messages/" },
    ],
  };
}
