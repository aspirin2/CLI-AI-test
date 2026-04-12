"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type EmptyStateProps = {
  newTitle: string
  newPrompt: string
  onTitleChange: (value: string) => void
  onPromptChange: (value: string) => void
  onCreateRun: () => void
  isCreating: boolean
  actionError?: string | null
}

const promptTemplate = `以下の観点で競合比較を行い、提案骨子を作成してください。
- 主要3社の強み・弱み
- 想定顧客セグメント別の訴求案
- 90日間の実行プラン`

export function EmptyState({
  newTitle,
  newPrompt,
  onTitleChange,
  onPromptChange,
  onCreateRun,
  isCreating,
  actionError,
}: EmptyStateProps) {
  const canCreate = newTitle.trim().length > 0 && newPrompt.trim().length > 0 && !isCreating

  return (
    <section className="flex min-h-[68vh] items-center justify-center px-4 py-10">
      <Card className="w-full max-w-3xl border-slate-300 shadow-[0_24px_64px_rgba(15,23,42,0.12)]">
        <CardHeader className="space-y-3 pb-4">
          <CardTitle className="text-2xl font-bold text-slate-900 md:text-3xl">
            最初の案件を作成して、AIチームの進行を始めましょう
          </CardTitle>
          <CardDescription className="text-sm leading-6 text-slate-600">
            案件を作成すると、AIチームが工程を進め、進み具合がここに表示されます。
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="new-title">
              案件名
            </label>
            <Input
              id="new-title"
              value={newTitle}
              onChange={(event) => onTitleChange(event.target.value)}
              placeholder="例: 競合比較から提案骨子を作成"
              className="h-12 text-base"
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="new-prompt">
              依頼内容
            </label>
            <Textarea
              id="new-prompt"
              value={newPrompt}
              onChange={(event) => onPromptChange(event.target.value)}
              placeholder={promptTemplate}
              className="min-h-[180px] text-base leading-6"
            />
            <p className="text-xs text-slate-500">入力例テンプレートを参考に、目的と成果物を具体化してください。</p>
          </div>

          {actionError ? <p className="text-sm font-medium text-rose-700">{actionError}</p> : null}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Button size="lg" onClick={onCreateRun} disabled={!canCreate} className="h-12 px-8 text-base font-semibold">
              {isCreating ? "作成中..." : "案件を作成"}
            </Button>
            <Button variant="outline" size="lg" disabled className="h-12 px-7 text-base">
              サンプル案件を作成
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  )
}
