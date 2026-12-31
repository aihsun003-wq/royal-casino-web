export const dynamic = "force-static";
import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return { name: "FOG · Royal Casino", short_name: "FOG", description: "קזינו וירטואלי בעברית — מטבעות וירטואליים בלבד", start_url: "/", display: "standalone", background_color: "#0a0a0c", theme_color: "#0a0a0c", lang: "he", dir: "rtl", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }] };
}
