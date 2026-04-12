"use client"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

const STAGES = [
  "Intake",
  "Planning",
  "Dispatch",
  "Research",
  "Evidence",
  "Synthesis",
  "Critic",
  "Human Gate",
  "Finalize",
] as const

type ProgressStepperProps = {
  currentStage: string
  retriedStage?: string
}

export function ProgressStepper({ currentStage, retriedStage }: ProgressStepperProps) {
  const currentIndex = STAGES.findIndex((stage) => stage === currentStage)

  return (
    <div className="w-full overflow-x-auto pb-1">
      <div className="inline-flex min-w-max items-center gap-2">
        {STAGES.map((stage, index) => {
          const isCompleted = currentIndex >= 0 && index < currentIndex
          const isCurrent = index === currentIndex
          const isRetried = retriedStage === stage

          return (
            <div key={stage} className="inline-flex items-center gap-2">
              <div
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs whitespace-nowrap transition-colors",
                  isCompleted && "border-slate-700 bg-slate-700 text-white",
                  isCurrent && "border-slate-700 bg-white font-bold text-slate-900 ring-2 ring-slate-700",
                  !isCompleted && !isCurrent && "border-slate-200 bg-slate-100 text-slate-400",
                )}
              >
                <span>{stage}</span>
                {isRetried ? (
                  <Badge variant="warning" className="h-4 min-w-4 rounded-full px-1 text-[10px] leading-none">
                    ●
                  </Badge>
                ) : null}
              </div>

              {index < STAGES.length - 1 ? (
                <div
                  aria-hidden
                  className={cn(
                    "h-px w-6 border-t border-slate-300 md:w-10",
                    isCompleted ? "border-solid" : "border-dashed",
                  )}
                />
              ) : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export { STAGES as PROGRESS_STAGES }
