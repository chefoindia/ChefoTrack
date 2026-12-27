import type { MetadataRoute } from "next";

/** Installable web app: "Install ChefoTrack" in Chrome/Edge, "Add to Home Screen" on phones. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "ChefoTrack — Owner portal",
    short_name: "ChefoTrack",
    description: "Attendance, live map, tasks, leaves, quotations and invoices for your team.",
    // Sign-in sends a signed-in owner straight to their dashboard, and everyone else to the sign-in form.
    start_url: "/login?source=app",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1F5FAF",
    categories: ["business", "productivity"],
    icons: [
      { src: "/app-icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/app-icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Live map", url: "/live", icons: [{ src: "/app-icons/icon-192.png", sizes: "192x192" }] },
      { name: "Quotations", url: "/business/quotations", icons: [{ src: "/app-icons/icon-192.png", sizes: "192x192" }] },
      { name: "Invoices", url: "/business/invoices", icons: [{ src: "/app-icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
