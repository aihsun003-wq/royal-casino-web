import "./globals.css";
import { Shell } from "@/components/shell";
import { ClientGate } from "@/components/clientGate";
export const metadata = { title: "FOG · Royal Casino", description: "קזינו וירטואלי בעברית" };
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const, themeColor: "#0a0805" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="he" dir="rtl"><body><Shell /><main><ClientGate>{children}</ClientGate></main></body></html>);
}
