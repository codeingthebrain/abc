import { memo, useMemo } from "react"
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from "@/components/ui/tooltip"
import { LoadingState } from "@/components/LoadingState"
import { cn } from "@/lib/utils"
import { Monitor, Server, Router, ShieldCheck, Zap, Globe, Cpu } from "lucide-react"
import { type NetworkConfig } from "@/types/network"
import { buildTopologyNodes } from "@/data/mockTopology"

interface TopologyViewProps {
  config: NetworkConfig
  loading?: boolean
}

type TopoStatus = "online" | "warning" | "offline"

const iconMap = {
  internal: Server,
  host: Monitor,
}

function StatusDot({ status }: { status: TopoStatus }) {
  return (
    <span className="relative flex h-2.5 w-2.5">
      {status === "online" && (
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
      )}
      <span
        className={cn(
          "relative inline-flex h-2.5 w-2.5 rounded-full ring-2 ring-white/70",
          status === "online" && "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,.8)]",
          status === "warning" && "bg-amber-500 shadow-[0_0_12px_rgba(245,158,11,.8)]",
          status === "offline" && "bg-rose-500 shadow-[0_0_12px_rgba(244,63,94,.7)]"
        )}
      />
    </span>
  )
}

function ipFor(index: number) {
  return `10.10.10.${10 + index}`
}

type Accent = "core" | "host";
type TopoNode = ReturnType<typeof buildTopologyNodes>[number];

function NodeCard({ node, ip, accent }: { node: TopoNode; ip: string; accent: Accent }) {
  const Icon = node.type === "internal" ? iconMap.internal : iconMap.host
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            className={cn(
              "group relative flex w-full min-w-36 flex-col items-center gap-2.5 overflow-hidden rounded-2xl border bg-card/90 px-4 py-3.5 shadow-[0_10px_30px_-14px_rgba(0,0,0,.35)] backdrop-blur transition-all duration-300 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              accent === "core" && "border-cyan-400/50 shadow-[0_0_0_1px_rgba(34,211,238,.25),0_18px_50px_-16px_rgba(15,164,175,.55)]",
              accent === "host" && "border-border/80 hover:border-cyan-400/60 hover:shadow-[0_20px_45px_-16px_rgba(15,164,175,.5)]",
            )}
          />
        }
      >
        <span
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-[3px]",
            accent === "core" && "bg-gradient-to-r from-cyan-300 via-teal-500 to-cyan-300",
            accent === "host" && "bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent",
          )}
        />
        <span
          className={cn(
            "pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl",
            accent === "core" && "bg-cyan-400/25",
            accent === "host" && "bg-teal-400/15",
          )}
        />
        <div className="flex w-full items-center justify-between gap-2">
          <div
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-xl border shadow-sm transition-transform duration-300 group-hover:scale-110",
              accent === "core" && "border-cyan-300/50 bg-gradient-to-br from-[#0FA4AF] to-[#0b6f77] text-white",
              accent === "host" && "border-border bg-gradient-to-br from-cyan-50 to-teal-50 text-[#0b6f77] dark:from-cyan-950/60 dark:to-teal-950/40 dark:text-cyan-200",
            )}
          >
            <Icon className="h-4 w-4" />
          </div>
          <StatusDot status={node.status} />
        </div>
        <div className="w-full text-center">
          <p className="truncate text-[13px] font-extrabold tracking-tight text-foreground">{node.label}</p>
          <p className="mt-0.5 font-mono text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">{ip}</p>
          <div className="mx-auto mt-2 flex w-fit items-center gap-1.5 rounded-full border border-border/70 bg-muted/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                node.status === "online" && "bg-emerald-500",
                node.status === "warning" && "bg-amber-500",
                node.status === "offline" && "bg-rose-500"
              )}
            />
            {node.status}
          </div>
        </div>
        <div className="flex h-4 items-end gap-[3px] opacity-70">
          {[7, 12, 5, 14, 9, 11, 6].map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}px` }}
              className="w-[3px] rounded-full bg-gradient-to-t from-[#0FA4AF] to-[#AFDDE5]"
            />
          ))}
        </div>
      </TooltipTrigger>
      <TooltipContent className="max-w-56">
        <p className="text-xs font-semibold">{node.detail}</p>
        <p className="mt-1 font-mono text-[11px] text-muted-foreground">{ip} • 1 Gbps • TLS</p>
      </TooltipContent>
    </Tooltip>
  )
}

function TopologyViewComponent({ config, loading }: TopologyViewProps) {
  const built = useMemo(() => buildTopologyNodes(config), [config]);
  const internalNode = built.find((n) => n.type === "internal")
  const hostNodes = built.filter((n) => n.type === "host")
  const onlineCount = built.filter((node) => node.status === "online").length

  if (loading) return <LoadingState rows={4} />

  return (
    <TooltipProvider>
      <div className="topo-canvas relative overflow-hidden rounded-2xl border border-cyan-200/40 dark:border-white/10">
        <div className="topo-grid pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-cyan-300/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 top-1/3 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-cyan-950/10 bg-white/60 px-4 py-3 backdrop-blur-md dark:border-white/10 dark:bg-white/[0.03] sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0FA4AF] to-[#0b6f77] text-white shadow-lg">
              <Globe className="h-4 w-4" />
            </span>
            <div>
              <p className="flex items-center gap-2 text-[13px] font-extrabold tracking-tight">
                LIVE NETWORK MAP
                <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold tracking-widest text-emerald-600">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                    <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </span>
                  LIVE
                </span>
              </p>
              <p className="font-mono text-[11px] text-muted-foreground">10.10.10.0/24 • containerlab • mesh</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="flex items-center gap-1.5 rounded-full border border-cyan-200/70 bg-cyan-50/80 px-3 py-1.5 text-cyan-800 dark:border-white/10 dark:bg-white/5 dark:text-cyan-200">
              <Cpu className="h-3.5 w-3.5" /> {hostNodes.length} hosts
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50/90 px-3 py-1.5 text-emerald-700 dark:border-white/10 dark:bg-white/5 dark:text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" /> {onlineCount} online
            </span>
            <span className="hidden items-center gap-1.5 rounded-full border border-violet-200/70 bg-violet-50/90 px-3 py-1.5 text-violet-700 sm:flex dark:border-white/10 dark:bg-white/5 dark:text-violet-300">
              <Zap className="h-3.5 w-3.5" /> 1 Gbps
            </span>
          </div>
        </div>

        <div className="relative px-4 pb-5 pt-6 sm:px-8">
          {internalNode && (
            <div className="flex flex-col items-center">
              <div className="mb-3 flex items-center gap-2 rounded-full border border-cyan-200/60 bg-white/80 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#0b6f77] shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-cyan-200"><Router className="h-3.5 w-3.5" /> Core segment • gw 10.10.10.1</div>
              <div className="w-full max-w-72">
                <NodeCard node={internalNode} ip="10.10.10.1" accent="core" />
              </div>
            </div>
          )}

          {hostNodes.length > 0 && (
            <>
              <div className="mx-auto h-9 w-px bg-gradient-to-b from-[#0FA4AF] to-cyan-300/40" />
              <div className="relative mx-auto h-[3px] w-[min(92%,46rem)] rounded-full bg-gradient-to-r from-transparent via-[#0FA4AF] to-transparent" />
              <div className="mx-auto grid w-full max-w-6xl grid-cols-2 justify-items-center gap-x-3 gap-y-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {hostNodes.map((host, i) => (
                  <div key={host.id} className="relative flex w-full max-w-48 flex-col items-center">
                    <div className="h-7 w-[2px] bg-gradient-to-b from-[#0FA4AF]/80 to-[#0FA4AF]/20" />
                    <NodeCard node={host} ip={ipFor(i + 1)} accent="host" />
                    <span className="mt-1.5 font-mono text-[10px] text-muted-foreground">eth{i + 1} • 1 Gbps</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}

export const TopologyView = memo(TopologyViewComponent)
