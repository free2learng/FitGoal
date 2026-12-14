import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FitGoal",
    template: "%s · FitGoal"
  },
  description: "Workouts, nutrition tracking, hydration, and guided coaching built for every device.",
  applicationName: "FitGoal",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "FitGoal"
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#090d14" }
  ]
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased selection:bg-fit-primary/25">{children}</body>
    </html>
  );
}
