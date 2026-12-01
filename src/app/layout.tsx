import "@fontsource-variable/inter";
import type { Metadata } from "next";
import "./globals.css";
import "@/components/ui/overlays.css";

export const metadata: Metadata = {
  title: { default: "WorkTrack | TA Connect", template: "%s | WorkTrack" },
  description: "Daily work reporting, timesheets and analytics.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
