import { useState } from "react"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Activity, BarChart3, TrendingUp, AlertTriangle } from "lucide-react"

interface MetricStat {
  label: string
  value: string
  change: string
  trend: "up" | "down" | "neutral"
  icon: React.ElementType
  color: string
}

const generateData = (points: number, base: number) =>
  Array.from({ length: points }, (_, i) => ({
    name: `t-${points - i}`,
    value: Math.round(base + Math.sin(i / 3) * 20 + Math.random() * 15),
  }))

export function MetricsChart({ stats }: { stats: MetricStat[] }) {
  const [timeRange, setTimeRange] = useState("24h")
  const trafficData = generateData(24, 120)
  const alertData = generateData(24, 15)

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {stats.map((stat) => (
        <Card key={stat.label} className="card-premium p-5 group">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-${stat.color}/10 text-${stat.color} shadow-lg group-hover:scale-110 transition-transform`}>
                <stat.icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-extrabold tracking-tight text-foreground">{stat.value}</p>
              </div>
            </div>
            <div className={`flex items-center gap-1 text-xs font-bold ${stat.trend === "up" ? "text-emerald-600 dark:text-emerald-400" : stat.trend === "down" ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground"}`}>
              {stat.trend === "up" ? <TrendingUp className="h-3 w-3" /> : stat.trend === "down" ? <AlertTriangle className="h-3 w-3" /> : <BarChart3 className="h-3 w-3" />}
              {stat.change}
            </div>
          </div>
          <div className="h-24 w-full overflow-hidden">
            <ResponsiveContainer width="100%" height={100}>
              <LineChart data={generateData(24, 100)}>
                <CartesianGrid strokeDasharray="2 2" vertical={false} opacity={0.3} />
                <XAxis dataKey="name" hide axisLine={false} tickLine={false} tick={{ fontSize: 10 }} />
                <YAxis hide domain={["auto", "auto"]} />
                <Tooltip contentStyle={{ backgroundColor: "#fff", border: "1px solid #0FA4AF", borderRadius: 8 }} />
                <Line type="monotone" dataKey="value" stroke="#0FA4AF" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: "#0FA4AF" }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      ))}
    </div>
  )
}