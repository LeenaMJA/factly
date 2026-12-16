import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./appearance/edition.css";
import "./appearance/editor.css";

export const metadata: Metadata = {
  title: "Factly • Fun facts, checked",
  description:
    "Share surprising facts, see the sources, and meet people who love a good rabbit hole.",
  openGraph: {
    title: "Factly | Can you spot the mountain in five seconds?",
    description:
      "Try the five-second challenge. Then join the trivia club and find your next fact, with the source included.",
    type: "website",
    siteName: "Factly",
    images: [
      {
        url: "https://factly-social.chippersundae2.chatgpt.site/media/wave.jpg",
        alt: "Hokusai’s Great Wave, The Met, JP1847",
      },
    ],
  },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.svg", apple: "/icon-180.png" },
  appleWebApp: { capable: true, title: "Factly", statusBarStyle: "default" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf8f0",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
