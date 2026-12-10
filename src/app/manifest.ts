import type { MetadataRoute } from "next";
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wajahat Naqvi — Full-Stack Developer",
    short_name: "Wajahat Naqvi",
    description:
      "Portfolio of Wajahat Naqvi, a full-stack developer in Lahore building React interfaces, Laravel backends, APIs and integrations.",
    start_url: "/",
    display: "browser",
    background_color: "#e4e7e1",
    theme_color: "#e4e7e1",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
