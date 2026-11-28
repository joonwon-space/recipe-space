import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_KR } from "next/font/google";
import "./globals.css";

// 한글 글리프는 subset 지정이 안 돼서 preload 하지 않고 unicode-range 로 필요한 만큼만 받는다
const plexSansKr = IBM_Plex_Sans_KR({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  preload: false,
  variable: "--font-plex-kr",
});

export const metadata: Metadata = {
  title: "Recipe Space",
  description: "내 레시피를 기록하고 다른 사람의 레시피를 저장해요",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${plexSansKr.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
