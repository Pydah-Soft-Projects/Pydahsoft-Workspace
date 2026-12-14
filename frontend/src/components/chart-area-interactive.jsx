import * as React from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

const progressChartConfig = {
  progress: {
    label: "Completion %",
    color: "var(--chart-1)",
  },
  target: {
    label: "Target %",
    color: "var(--chart-2)",
  },
}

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
  activeProjects = [],
  timeUtilization = {},
}) {
  const [viewMode, setViewMode] = React.useState("progress")

  const projectSeries = React.useMemo(() => {
    if (!activeProjects || activeProjects.length === 0) {
      return [{ name: "No Projects", progress: 0, target: 100 }]
    }
    return activeProjects.slice(0, 10).map((p, idx) => ({
      name:
        p.projectId ||
        (p.name ? p.name.slice(0, 14) : `PRJ-${idx + 1}`),
      fullName: p.name || `Project ${idx + 1}`,
      progress: Math.min(100, Math.max(0, Number(p.progress) || 0)),
      target: 100,
    }))
  }, [activeProjects])

  const hoursSeries = React.useMemo(() => {
    const est = Number(timeUtilization.totalEstimatedHours) || 0
    const act = Number(timeUtilization.totalActualHours) || 0
    const remaining = Math.max(0, Number((est - act).toFixed(1)))
    return [
      { category: "Estimated", estimated: est, actual: 0 },
      { category: "Logged", estimated: 0, actual: act },
      { category: "Remaining", estimated: remaining, actual: 0 },
    ]
  }, [timeUtilization])

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {viewMode === "progress"
            ? "Project Completion Trajectory"
            : "Resource Hours Allocation"}
        </CardTitle>
        <CardDescription className="text-xs">
          {viewMode === "progress"
            ? "Completion percentage across active workspace projects"
            : "Organization-wide estimated vs. actual tracked hours"}
        </CardDescription>
        <CardAction>
          <ToggleGroup
            multiple={false}
            value={[viewMode]}
            onValueChange={(val) => {
              if (val && val[0]) setViewMode(val[0])
            }}
            variant="outline"
            size="sm"
          >
            <ToggleGroupItem value="progress" className="text-xs px-3">
              Progress
            </ToggleGroupItem>
            <ToggleGroupItem value="hours" className="text-xs px-3">
              Hours
            </ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>

      <CardContent className="px-2 pt-2 sm:px-6 sm:pt-4">
        {viewMode === "progress" ? (
          <ChartContainer
            config={progressChartConfig}
            className="aspect-auto h-[240px] w-full"
          >
            <AreaChart data={projectSeries} margin={{ left: 4, right: 12, top: 8 }}>
              <defs>
                <linearGradient id="fillCampoProgress" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-progress)" stopOpacity={0.85} />
                  <stop offset="95%" stopColor="var(--color-progress)" stopOpacity={0.08} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                domain={[0, 100]}
                tickLine={false}
                axisLine={false}
                width={32}
                tickFormatter={(v) => `${v}%`}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dot" />}
              />
              <Area
                dataKey="progress"
                type="monotone"
                fill="url(#fillCampoProgress)"
                stroke="var(--color-progress)"
                strokeWidth={2.2}
              />
            </AreaChart>
          </ChartContainer>
        ) : (
          <ChartContainer
            config={hoursChartConfig}
            className="aspect-auto h-[240px] w-full"
          >
            <BarChart data={hoursSeries} margin={{ left: 4, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="category"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={36}
                tickFormatter={(v) => `${v}h`}
              />
              <ChartTooltip
                cursor={false}
                content={<ChartTooltipContent indicator="dashed" />}
              />
              <Bar
                dataKey="estimated"
                fill="var(--color-estimated)"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="actual"
                fill="var(--color-actual)"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  )
}
