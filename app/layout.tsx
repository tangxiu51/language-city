import type { Metadata } from "next";
import "../globals.css";
export const metadata: Metadata = { title: "Language City", description: "英中日三语学习卡片" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="zh-CN"><body>{children}</body></html>; }
