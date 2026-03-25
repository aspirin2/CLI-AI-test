"use client"

import { useState } from "react"

type Theme = "purple" | "white" | "dark"

export default function Home() {
  const [theme, setTheme] = useState<Theme>("purple")

  const themes: { id: Theme; label: string }[] = [
    { id: "purple", label: "パープル" },
    { id: "white", label: "ホワイト" },
    { id: "dark", label: "ダーク" },
  ]

  return (
    <div className={`container theme-${theme}`}>
      <div className="theme-switcher">
        {themes.map((t) => (
          <button
            key={t.id}
            className={`theme-button ${theme === t.id ? "active" : ""}`}
            onClick={() => setTheme(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <main className="main">
        <h1 className="title">CLI AI Test</h1>
        <p className="subtitle">Next.js & Vercel で構築されたシンプルなHP</p>

        <div className="features">
          <div className="card">
            <h2>高速</h2>
            <p>Next.js の最適化により、高速なページ読み込みを実現します。</p>
          </div>

          <div className="card">
            <h2>モダン</h2>
            <p>React と TypeScript を使用した最新の開発体験を提供します。</p>
          </div>

          <div className="card">
            <h2>スケーラブル</h2>
            <p>Vercel でホスティングし、グローバルに配信されます。</p>
          </div>
        </div>

        <a href="https://github.com/aspirin2/CLI-AI-test" className="cta-button">
          GitHub を見る
        </a>

        <footer className="footer">
          <p>Built with Next.js & Vercel</p>
        </footer>
      </main>
    </div>
  )
}
