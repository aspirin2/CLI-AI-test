"use client"

import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

type CastItem = {
  id: string
  name: string
  role: string
  color: string
  state: string
}

type RoleBoardProps = {
  cast: CastItem[]
}

type GroupKey = "in_progress" | "reviewing" | "waiting" | "done"

const groupLabels: Record<GroupKey, string> = {
  in_progress: "進行中",
  reviewing: "レビュー中",
  waiting: "待機中",
  done: "完了",
}

function normalizeState(state: string): GroupKey {
  if (state === "working" || state === "thinking") return "in_progress"
  if (state === "reviewing") return "reviewing"
  if (state === "done") return "done"
  return "waiting"
}

function stateBadgeVariant(state: string): "secondary" | "warning" | "success" | "outline" {
  if (state === "working" || state === "thinking") return "secondary"
  if (state === "reviewing") return "warning"
  if (state === "done") return "success"
  return "outline"
}

export function RoleBoard({ cast }: RoleBoardProps) {
  if (!cast.length) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-slate-600">
          まだエージェントが割り当てられていません
        </CardContent>
      </Card>
    )
  }

  const grouped = cast.reduce<Record<GroupKey, CastItem[]>>(
    (acc, member) => {
      const key = normalizeState(member.state)
      acc[key].push(member)
      return acc
    },
    {
      in_progress: [],
      reviewing: [],
      waiting: [],
      done: [],
    },
  )

  const groupOrder: GroupKey[] = ["in_progress", "waiting", "reviewing", "done"]

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {groupOrder.map((groupKey) => {
        const members = grouped[groupKey]
        return (
          <Card key={groupKey}>
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 pb-3">
              <CardTitle className="text-base font-semibold text-slate-900">{groupLabels[groupKey]}</CardTitle>
              <Badge variant="secondary">{members.length}件</Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              {members.length ? (
                members.map((member) => {
                  const isWaiting = member.state === "waiting" || member.state === "idle"

                  return (
                    <div
                      key={member.id}
                      className={[
                        "rounded-lg border bg-white p-3",
                        isWaiting ? "border-amber-300" : "border-slate-200",
                      ].join(" ")}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              aria-hidden
                              className="inline-block h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: member.color || "#64748b" }}
                            />
                            <p className="truncate text-sm font-semibold text-slate-900">{member.name}</p>
                          </div>
                          <p className="truncate text-xs text-slate-600">{member.role}</p>
                        </div>
                        <Badge variant={stateBadgeVariant(member.state)} className="shrink-0 capitalize">
                          {member.state}
                        </Badge>
                      </div>
                    </div>
                  )
                })
              ) : (
                <p className="text-sm text-slate-500">該当エージェントなし</p>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
