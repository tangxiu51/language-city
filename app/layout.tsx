import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Language City", description: "一个安静、私人的中英日三语语言词典。", manifest: "/manifest.webmanifest", icons: { icon: "/icon.svg", apple: "/icon.svg" } };
export const viewport: Viewport = { themeColor: "#f7f7f5", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
