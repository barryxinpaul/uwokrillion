import "@fontsource/caprasimo/400.css";
import "@fontsource-variable/figtree/index.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { GAME } from "@/lib/config";

export const metadata: Metadata = {
  title: `${GAME.name}: a daily walk to University College`,
  description: "Four questions a day about Western and London. The rarer your answer, the further you walk.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f3efe6",
  // Makes room for the keyboard on Android. globals.css and useViewport cover iPhones.
  interactiveWidget: "resizes-content",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-CA">
      <body>{children}</body>
    </html>
  );
}
