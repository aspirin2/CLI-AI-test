import type { Metadata } from "next"

import "./globals.css"

export const metadata: Metadata = {
  title: "案件管理",
  description: "案件の作成と進行を管理する画面",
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
