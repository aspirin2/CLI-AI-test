import type { Metadata } from "next"

import "./globals.css"

export const metadata: Metadata = {
  title: "Shogun Multi-Agent Console",
  description: "Character based multi-agent orchestration frontend shell",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}
