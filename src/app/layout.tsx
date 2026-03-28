import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MC-CSK Simulator | Molecular Communication Channel Visualizer",
  description:
    "Interactive real-time simulation of Molecular Communication using Concentration Shift Keying (CSK). Visualize Brownian motion, drift, ISI, and binary signal detection in a 2D diffusive channel.",
  keywords: [
    "molecular communication",
    "CSK",
    "concentration shift keying",
    "Brownian motion",
    "diffusion",
    "ISI",
    "nanonetworks",
    "simulation",
  ],
  openGraph: {
    title: "MC-CSK Simulator",
    description: "Real-time Molecular Communication channel simulation with CSK modulation",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
