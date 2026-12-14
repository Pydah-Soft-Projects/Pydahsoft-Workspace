import * as React from "react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  TrendingUpIcon,
  AlertTriangleIcon,
  ArrowUpRightIcon,
  FolderKanbanIcon,
  UsersIcon,
  GaugeIcon,
} from "lucide-react"

const DEFAULT_CARD_ICONS = [
  FolderKanbanIcon,
  UsersIcon,
  AlertTriangleIcon,
  GaugeIcon,
]

const TOP_BORDER_ACCENTS = [
  "border-t-2 border-t-[#071c46] dark:border-t-[#00c5b5]",
  "border-t-2 border-t-[#00c5b5]",
  "border-t-2 border-t-[#009e91]",
  "border-t-2 border-t-[#38bdf8]",
]

export function SectionCards({ cards = [] }) {
  return (
    <div className="grid grid-cols-1 gap-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:from-[#00c5b5]/[0.06] *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs @xl/main:grid-cols-2 @5xl/main:grid-cols-4 dark:*:data-[slot=card]:from-[#00c5b5]/[0.04] dark:*:data-[slot=card]:to-card">
      {cards.map((item, idx) => {
        const isAlert = item.tone === "alert"
        const IconComp = item.icon || DEFAULT_CARD_ICONS[idx % DEFAULT_CARD_ICONS.length]
        const borderAccent = isAlert
          ? "border-t-2 border-t-rose-500"
          : TOP_BORDER_ACCENTS[idx % TOP_BORDER_ACCENTS.length]

        return (
          <Card
            key={item.title}
            onClick={item.onClick}
            className={`@container/card transition-all ${borderAccent} ${
              item.onClick
                ? "cursor-pointer hover:border-[#00c5b5]/60 hover:shadow-[0_12px_30px_-10px_rgba(0,197,181,0.25)]"
                : ""
            }`}
          >
            <CardHeader>
              <div className="flex items-center gap-2">
                <span
                  className={`flex size-7 shrink-0 items-center justify-center rounded-lg border ${
                    isAlert
                      ? "border-rose-500/25 bg-rose-500/10 text-rose-500"
                      : "border-[#00c5b5]/25 bg-[#00c5b5]/12 text-[#009e91] dark:text-[#19d6c6]"
                  }`}
                >
                  <IconComp className="size-3.5" />
                </span>
                <CardDescription className="font-semibold text-xs">
                  {item.title}
                </CardDescription>
              </div>

              <CardTitle
                className={`mt-1 text-2xl font-extrabold tabular-nums @[250px]/card:text-3xl ${
                  isAlert ? "text-rose-500" : "text-foreground"
                }`}
              >
                {item.value}
              </CardTitle>

              {item.badge && (
                <CardAction>
                  <Badge
                    variant="outline"
                    className={
                      isAlert
                        ? "border-rose-500/30 bg-rose-500/8 text-rose-500"
                        : "border-[#00c5b5]/35 bg-[#00c5b5]/10 text-[#009e91] dark:text-[#19d6c6]"
                    }
                  >
                    {isAlert ? (
                      <AlertTriangleIcon className="size-3" />
                    ) : (
                      <TrendingUpIcon className="size-3" />
                    )}
                    {item.badge}
                  </Badge>
                </CardAction>
              )}
            </CardHeader>
            <CardFooter className="flex-col items-start gap-1 text-xs">
              <div className="line-clamp-1 flex items-center gap-1.5 font-semibold text-foreground">
                <span>{item.footerTitle}</span>
                {item.onClick && <ArrowUpRightIcon className="size-3.5 text-[#00c5b5]" />}
              </div>
              {item.footerSubtitle && (
                <div className="text-muted-foreground line-clamp-1">
                  {item.footerSubtitle}
                </div>
              )}
            </CardFooter>
          </Card>
        )
      })}
    </div>
  )
}
