import type { MetadataRoute } from "next";

/** Makes the app installable. It opens on the dashboard, full screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/app/dashboard",
    name: "BudgitUrself",
    short_name: "BudgitUrself",
    start_url: "/app/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#047857",
    theme_color: "#047857",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
