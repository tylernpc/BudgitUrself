import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Roboto, Roboto_Flex } from "next/font/google";
import { ServiceWorker } from "@/components/service-worker";
import "./globals.css";

const roboto = Roboto({ variable: "--font-roboto", subsets: ["latin"] });
// Stands in for YouTube Marquee, which is not licensed for use outside YouTube.
// `font-display` in globals.css narrows it with the width axis requested here.
const robotoFlex = Roboto_Flex({
  variable: "--font-roboto-flex",
  subsets: ["latin"],
  axes: ["wdth", "opsz"],
});

export const metadata: Metadata = {
  title: {
    default: "BudgitUrself",
    template: "%s · BudgitUrself",
  },
  description:
    "Manual budgeting that shows you exactly what you can spend after every obligation is covered.",
  // Lets a screen's colour run up behind the clock once it is on a home screen.
  appleWebApp: { capable: true, title: "BudgitUrself", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  viewportFit: "cover",
  // Keeps sheets above the keyboard on Android.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The variables sit on <html> because that is where Tailwind resolves --font-sans.
    <html lang="en" className={`${roboto.variable} ${robotoFlex.variable}`}>
      <body className="antialiased">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
