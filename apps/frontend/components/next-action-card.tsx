"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { RunStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

type NextActionCardProps = {
  status: RunStatus
  waitingApproval: boolean
  conditionText?: string
  onApprove: () => void
  onStartRun?: () => void
  isStartingRun?: boolean
}

type StatusPresentation = {
  title: string
  message: string
  cardClass: string
  badgeVariant: "secondary" | "warning" | "danger" | "success"
  badgeLabel: string
}

const statusPresentationMap: Record<RunStatus, StatusPresentation> = {
  draft: {
    title: "次アクション",
    message: "案件を開始してください",
    cardClass: "border-slate-200 bg-slate-50",
    badgeVariant: "secondary",
    badgeLabel: "未開始",
  },
  running: {
    title: "次アクション",
    message: "AIが作業中です。進行をお待ちください",
    cardClass: "border-slate-200 bg-slate-50",
    badgeVariant: "secondary",
    badgeLabel: "進行中",
  },
  waiting_approval: {
    title: "次アクション",
    message: "意思決定待ちです。確認して判断してください",
    cardClass: "border-amber-200 bg-amber-50",
    badgeVariant: "warning",
    badgeLabel: "意思決定待ち",
  },
  paused: {
    title: "次アクション",
    message: "一時停止中です",
    cardClass: "border-amber-200 bg-amber-50",
    badgeVariant: "warning",
    badgeLabel: "一時停止",
  },
  failed: {
    title: "次アクション",
    message: "処理に失敗しました",
    cardClass: "border-rose-200 bg-rose-50",
    badgeVariant: "danger",
    badgeLabel: "失敗",
  },
  completed: {
    title: "次アクション",
    message: "完了しました",
    cardClass: "border-emerald-200 bg-emerald-50",
    badgeVariant: "success",
    badgeLabel: "完了",
  },
}

export function NextActionCard({
  status,
  waitingApproval,
  conditionText,
  onApprove,
  onStartRun,
  isStartingRun = false,
}: NextActionCardProps) {
  const currentStatus: RunStatus = waitingApproval ? "waiting_approval" : status
  const presentation = statusPresentationMap[currentStatus]

  const detailText =
    currentStatus === "paused" || currentStatus === "failed"
      ? conditionText ?? "追加の情報はありません。"
      : conditionText

  return (
    <Card className={cn("transition-colors", presentation.cardClass)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-base font-semibold text-slate-900">{presentation.title}</CardTitle>
          <Badge variant={presentation.badgeVariant}>{presentation.badgeLabel}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-sm leading-6 text-slate-800">{presentation.message}</p>

        {detailText ? <p className="text-xs leading-5 text-slate-600">{detailText}</p> : null}

        {currentStatus === "draft" ? (
          <Button type="button" onClick={onStartRun} disabled={!onStartRun || isStartingRun} className="w-full sm:w-auto">
            {isStartingRun ? "開始中..." : "案件を開始"}
          </Button>
        ) : null}

        {currentStatus === "waiting_approval" ? (
          <Button type="button" onClick={onApprove} className="w-full sm:w-auto">
            意思決定へ
          </Button>
        ) : null}
      </CardContent>
    </Card>
  )
}
