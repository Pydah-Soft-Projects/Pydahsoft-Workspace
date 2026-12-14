import * as React from "react"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

const hoursChartConfig = {
  estimated: {
    label: "Estimated Hours",
    color: "var(--chart-2)",
  },
  actual: {
    label: "Logged Hours",
    color: "var(--chart-1)",
  },
}

export function ChartAreaInteractive({
  timeUtilization = {},
}) {
  const hoursSeries = React.useMemo(() => {
    const est = Number(timeUtilization.totalEstimatedHours) || 0
    const act = Number(timeUtilization.totalActualHours) || 0
    const remaining = Math.max(0, Number((est - act).toFixed(1)))
    return [
      { category: "Estimated", estimated: est, actual: 0 },
      { category: "Logged",    estimated: 0,   actual: act },
      { category: "Remaining", estimated: remaining, actual: 0 },
    ]
  }, [timeUtilization])

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Resource Hours</CardTitle>
      </CardHeader>
      <CardContent className="px-2 pt-2 sm:px-6 sm:pt-4">
        <ChartContainer config={hoursChartConfig} className="aspect-auto h-[220px] w-full">
          <BarChart data={hoursSeries} margin={{ left: 4, right: 12, top: 8 }}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="category" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} width={36} tickFormatter={(v) => `${v}h`} />
            <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
            <Bar dataKey="estimated" fill="var(--color-estimated)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="actual"    fill="var(--color-actual)"    radius={[6, 6, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
