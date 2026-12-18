import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Electro Ibtisam, l'électroménager à offrir au Maroc",
    short_name: "Electro Ibtisam",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#1c2559",
    lang: "fr-MA",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
