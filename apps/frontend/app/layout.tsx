import type { Metadata } from "next"

import "./globals.css"

export const metadata: Metadata = {
  title: "実行管理",
  description: "マルチエージェント実行管理画面",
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
