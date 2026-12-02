import { useEffect, useState } from "react"
import {
  Activity,
  ArrowUpRight,
  AlertTriangle,
  Clock3,
  Crosshair,
  GitFork,
  Globe,
  Layers,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Server,
  ShieldCheck,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { getNetworkMapData, type NetworkMapAttack, type NetworkMapHost, type NetworkMapPayload } from "@/services/api"

function errorMessage(cause: unknown) {
  if (cause instanceof Error) return cause.message
  if (cause && typeof cause === "object" && "message" in cause && typeof cause.message === "string") {
    return cause.message
  }
  return "Unable to load network map data."
}

function formatTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value || "Unknown time" : date.toLocaleString()
}

function statusStyle(status: NetworkMapHost["status"]) {
  if (status === "attacked") return "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300"
  if (status === "online") return "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
  return "border-slate-400/25 bg-slate-500/10 text-slate-600 dark:text-slate-300"
}

function attackColor(attack: NetworkMapAttack) {
  return attack.color || "#64748b"
}

function HostCard({
  host,
  onSelect,
}: {
  host: NetworkMapHost
  onSelect: (host: NetworkMapHost) => void
}) {
  const recentTypes = [...new Set(host.recent_attacks.map((attack) => attack.attack_type))]
  return (
    <button
      type="button"
      onClick={() => onSelect(host)}
      className={`group relative flex min-h-[68px] w-full items-center gap-3 overflow-hidden rounded-2xl border bg-white/90 px-3 py-2 text-left shadow-[0_8px_24px_-16px_rgba(15,23,42,.35)] transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 sm:px-4 ${host.status === "attacked" ? "border-orange-400/90" : "border-emerald-300/70"}`}
      aria-label={`Inspect ${host.hostname}, ${host.ip}, ${host.status}`}
    >
      <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl border ${host.status === "attacked" ? "border-orange-200 bg-orange-50 text-orange-500" : "border-emerald-200 bg-emerald-50 text-emerald-600"}`}>
        <Server className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm font-bold text-foreground">{host.hostname}</span>
          <span className={`h-2 w-2 rounded-full ${host.is_running ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,.65)]" : "bg-slate-400"}`} title={host.is_running ? "Online" : "Offline"} />
        </span>
        <span className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 font-mono text-[10px] text-teal-700 sm:text-[11px]">
          <span className="truncate">{host.ip}</span>
          <span className="hidden items-center gap-1 text-slate-400 sm:inline-flex"><Server className="h-3 w-3" />{host.image}</span>
        </span>
      </span>
      {recentTypes.length ? (
        <span className="max-w-[42%] shrink-0 truncate rounded-full bg-orange-400 px-3 py-1.5 text-center text-[9px] font-bold text-white shadow-sm sm:text-[10px]">
          Scan Happened ({host.total_attacks} {host.total_attacks === 1 ? "Attack" : "Attacks"})
        </span>
      ) : (
        <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-[9px] font-bold uppercase text-emerald-700 sm:text-[10px]">
          {host.is_running ? "Online" : "Offline"}
        </span>
      )}
    </button>
  )
}

function AttackDetail({ attack }: { attack: NetworkMapAttack }) {
  return (
    <div className="rounded-xl border border-border/70 bg-card p-3">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: attackColor(attack) }} />
          {attack.label}
        </span>
        <Badge variant="outline" className="text-[9px] uppercase">{attack.severity}</Badge>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">{attack.message}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[10px] text-muted-foreground">
        <span>Source: {attack.attacker_ip || "Unknown"}</span>
        <span>Target: {attack.target_ip || "Unknown"}</span>
      </div>
      <p className="mt-2 text-[10px] text-muted-foreground">{formatTime(attack.timestamp)}</p>
    </div>
  )
}

function TargetedAlertCard({
  attack,
  index,
  hostname,
}: {
  attack: NetworkMapAttack
  index: number
  hostname?: string
}) {
  return (
    <article className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_8px_24px_-18px_rgba(15,23,42,.35)] transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_36px_-22px_rgba(15,23,42,.4)]">
      <span className="absolute inset-y-0 left-0 w-1" style={{ backgroundColor: attackColor(attack) }} />
      <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full opacity-[0.07] blur-2xl transition-opacity group-hover:opacity-[0.13]" style={{ backgroundColor: attackColor(attack) }} />
      <div className="relative p-4 pl-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-100 bg-slate-50">
              <ShieldCheck className="h-[18px] w-[18px]" style={{ color: attackColor(attack) }} />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="truncate text-sm font-bold text-slate-900">{attack.label}</h4>
                <span className="font-mono text-[9px] font-semibold tracking-wide text-slate-400">
                  ALERT {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <p className="mt-1 truncate text-[10px] font-medium text-slate-500">
                {attack.attack_type.replaceAll("_", " ")}
                {attack.origin_category ? ` · ${attack.origin_category} source` : ""}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-3 line-clamp-2 min-h-9 text-[11px] leading-[18px] text-slate-600">
          {attack.message}
        </p>

        <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
          <div className="min-w-0 flex-1">
            <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-slate-400">Source</p>
            <p className="mt-1 truncate font-mono text-[10px] font-semibold text-slate-700">{attack.attacker_ip || "Unknown"}</p>
          </div>
          <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400" />
          <div className="min-w-0 flex-1 text-right">
            <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-slate-400">Target</p>
            <p className="mt-1 truncate font-mono text-[10px] font-semibold text-slate-700">
              {hostname ? `${hostname} · ` : ""}{attack.target_ip || "Unknown"}
            </p>
          </div>
          <Crosshair className="ml-1 h-3.5 w-3.5 shrink-0 text-orange-500" />
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-[9px] text-slate-400">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full" style={{ backgroundColor: attackColor(attack) }} />
            IDS detection
          </span>
          <span className="inline-flex shrink-0 items-center gap-1"><Clock3 className="h-3 w-3" />{formatTime(attack.timestamp)}</span>
        </div>
      </div>
    </article>
  )
}

export default function NetworkMap() {
  const [data, setData] = useState<NetworkMapPayload | null>(null)
  const [selectedHost, setSelectedHost] = useState<NetworkMapHost | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [liveStream, setLiveStream] = useState(true)
  const [sourceFilter, setSourceFilter] = useState<"all" | "external" | "internal">("all")
  const [attackFilter, setAttackFilter] = useState("ALL")
  const [speed, setSpeed] = useState(1)

  const refresh = async (manual = false) => {
    if (manual) setRefreshing(true)
    try {
      const result = await getNetworkMapData()
      setData(result)
      setError(null)
    } catch (cause: unknown) {
      setError(errorMessage(cause))
    } finally {
      setLoading(false)
      if (manual) setRefreshing(false)
    }
  }

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const poll = async () => {
      try {
        const result = await getNetworkMapData()
        if (active) {
          setData(result)
          setError(null)
        }
      } catch (cause: unknown) {
        if (active) setError(errorMessage(cause))
      } finally {
        if (active && liveStream) {
          setLoading(false)
          timer = setTimeout(poll, 3000)
        } else if (active) {
          setLoading(false)
        }
      }
    }
    if (liveStream) void poll()
    return () => {
      active = false
      if (timer) clearTimeout(timer)
    }
  }, [liveStream])

  const hosts = data?.hosts ?? []
  const allAlerts = data?.recent_alerts ?? []
  const filteredAlerts = allAlerts.filter((attack) => (
    (sourceFilter === "all" || attack.origin_category === sourceFilter)
    && (attackFilter === "ALL" || attack.attack_type === attackFilter)
  ))
  const externalSourceCount = allAlerts.filter((attack) => attack.origin_category === "external").length
  const internalSourceCount = allAlerts.filter((attack) => attack.origin_category === "internal").length
  const hostCards = hosts.map((host) => {
    const hostAlerts = filteredAlerts.filter((attack) => (
      attack.target_ip === host.ip
      && (sourceFilter === "all" || attack.origin_category === sourceFilter)
      && (attackFilter === "ALL" || attack.attack_type === attackFilter)
    ))
    const recentHostAlerts = host.recent_attacks.filter((attack) => (
      (sourceFilter === "all" || attack.origin_category === sourceFilter)
      && (attackFilter === "ALL" || attack.attack_type === attackFilter)
    ))
    return { ...host, recent_attacks: recentHostAlerts, total_attacks: hostAlerts.length }
  })
  const onlineCount = hosts.filter((host) => host.is_running).length
  const attackedCount = hosts.filter((host) => host.total_attacks > 0).length
  const uniqueAlertTargets = new Set(filteredAlerts.map((attack) => attack.target_ip).filter(Boolean)).size
  const mapHeight = Math.max(220, 100 + hosts.length * 70)
  const sourceY = mapHeight / 2
  const rowY = (index: number) => 52 + index * 70
  const animatedHosts = hosts.filter((host) => host.is_running).slice(0, 12)
  const phaseLabel = filteredAlerts.some((attack) => attack.attack_type === "PORT_SCAN")
    ? "PHASE 1: RECONNAISSANCE & PORT-SCANNING"
    : filteredAlerts[0]
      ? `OBSERVED ACTIVITY: ${filteredAlerts[0].label.toUpperCase()}`
      : "WAITING FOR IDS ALERTS"
  const sequenceLabels = [...new Set(filteredAlerts.slice(0, 4).map((attack) => attack.label))]
  const attackTypes = Object.entries(data?.attack_types_config ?? {})

  return (
    <div className="page-wrap space-y-3 pb-8">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-teal-900/10 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-black tracking-tight text-slate-700 sm:text-lg">
              <span className="text-rose-500">Live Penetration</span>{" "}
              <span className="text-teal-500">Attack Lifecycle</span>
            </h2>
            <Badge className="h-5 rounded-full bg-orange-100 px-2 text-[9px] font-bold text-orange-700 hover:bg-orange-100">
              {phaseLabel}
            </Badge>
          </div>
          <p className="mt-1 text-[10px] leading-4 text-slate-500">
            <Globe className="mr-1 inline h-3 w-3 text-teal-600" />
            Observed IDS alerts{sequenceLabels.length ? `: ${sequenceLabels.join(" → ")}` : ": waiting for detected activity"}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="hidden items-center gap-1.5 text-[9px] font-semibold text-slate-500 sm:flex">
            Flow
            <input
              type="range"
              min="0.5"
              max="3"
              step="0.5"
              value={speed}
              onChange={(event) => setSpeed(Number(event.currentTarget.value))}
              aria-label="Flow animation speed"
              className="w-16 accent-orange-500"
            />
            <span className="w-6 tabular-nums">{speed}×</span>
          </label>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLiveStream((value) => !value)}
            aria-pressed={liveStream}
            className={liveStream ? "h-7 border-teal-300 bg-teal-50 text-[10px] text-teal-700 hover:bg-teal-100" : "h-7 text-[10px]"}
          >
            {liveStream ? <Pause /> : <Play />}
            Live Stream {liveStream ? "ON" : "OFF"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refresh(true)}
            disabled={loading || refreshing}
            className="h-7 text-[10px]"
          >
            <RefreshCw className={refreshing ? "animate-spin" : ""} />
            Sync
          </Button>
        </div>
      </header>

      {error && (
        <Card className="flex-row items-start gap-3 border border-destructive/30 bg-destructive/10 p-4 text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold">Network map could not be refreshed</p>
            <p className="mt-1 text-[11px]">{error}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void refresh(true)}>Retry</Button>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2 rounded-xl border border-teal-900/10 bg-white/70 px-3 py-2 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[9px] font-bold text-slate-500"><Radio className="mr-1 inline h-3 w-3" />Attacker Source:</span>
          {([
            ["all", "All Sources", allAlerts.length],
            ["external", "External", externalSourceCount],
            ["internal", "Internal", internalSourceCount],
          ] as const).map(([value, label, count]) => (
            <Button
              key={value}
              variant="outline"
              size="sm"
              onClick={() => setSourceFilter(value)}
              className={`h-6 rounded-full px-2 text-[9px] ${sourceFilter === value ? "border-slate-800 bg-slate-800 text-white hover:bg-slate-700 hover:text-white" : "h-6 border-slate-200 bg-white/70 px-2 text-[9px] text-slate-600"}`}
            >
              {label} ({count})
            </Button>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-1">
          <span className="mr-1 text-[9px] font-bold text-slate-500"><GitFork className="mr-1 inline h-3 w-3" /><Layers className="mr-1 inline h-3 w-3" />Type:</span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAttackFilter("ALL")}
            className={`h-6 rounded-full px-2 text-[9px] ${attackFilter === "ALL" ? "border-teal-600 bg-teal-600 text-white hover:bg-teal-700 hover:text-white" : "border-slate-200 bg-white/70 text-slate-600"}`}
          >
            All
          </Button>
          {attackTypes.map(([type, config]) => (
            <Button
              key={type}
              variant="outline"
              size="sm"
              onClick={() => setAttackFilter(type)}
              className={`h-6 rounded-full px-2 text-[9px] ${attackFilter === type ? "border-teal-600 bg-teal-600 text-white hover:bg-teal-700 hover:text-white" : "border-slate-200 bg-white/70 text-slate-600"}`}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: config.color }} />
              {config.label}
            </Button>
          ))}
        </div>
      </div>

      <Card className="gap-0 overflow-hidden rounded-2xl border border-teal-900/10 bg-[#effaf7] p-0 shadow-sm">
        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-3 text-xs text-muted-foreground">
            <RefreshCw className="h-4 w-4 animate-spin" /> Loading topology and IDS alerts…
          </div>
        ) : hosts.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
            <Server className="h-8 w-8 text-muted-foreground/60" />
            <p className="mt-3 text-sm font-bold text-foreground">No lab hosts are configured</p>
            <p className="mt-1 text-xs text-muted-foreground">Configure hosts in the project Containerlab topology.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div
              className="relative mx-auto min-w-[820px] max-w-[1500px] overflow-hidden px-4 py-6"
              style={{
                height: mapHeight + 52,
                backgroundImage: "radial-gradient(rgba(13,148,136,.10) .8px, transparent .8px)",
                backgroundSize: "16px 16px",
              }}
            >
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox={`0 0 1000 ${mapHeight}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <filter id="flow-glow" x="-100%" y="-100%" width="300%" height="300%">
                    <feGaussianBlur stdDeviation="3" result="blur" />
                    <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
                  </filter>
                </defs>
                {hosts.map((host, index) => {
                  const y = rowY(index)
                  const selectedHostAlerts = filteredAlerts.filter((attack) => attack.target_ip === host.ip)
                  const stroke = selectedHostAlerts.length ? "#f97316" : host.is_running ? "#2dd4bf" : "#94a3b8"
                  return (
                    <g key={host.id}>
                      <path
                        d={`M 300 ${sourceY} H 380 V ${y} H 425`}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={selectedHostAlerts.length ? 2 : 1.25}
                        strokeOpacity={host.is_running ? 0.8 : 0.35}
                        strokeDasharray={selectedHostAlerts.length ? "5 5" : "3 6"}
                      />
                      {liveStream && selectedHostAlerts.length > 0 && (
                        <path d={`M 300 ${sourceY} H 380 V ${y} H 425`} fill="none" stroke="#f97316" strokeWidth="1" strokeDasharray="5 6">
                          <animate attributeName="stroke-dashoffset" from="20" to="0" dur={`${1.2 / speed}s`} repeatCount="indefinite" />
                        </path>
                      )}
                    </g>
                  )
                })}
                {liveStream && animatedHosts.filter((host) => filteredAlerts.some((alert) => alert.target_ip === host.ip)).map((host) => {
                  const index = hosts.findIndex((item) => item.id === host.id)
                  const color = filteredAlerts.find((attack) => attack.target_ip === host.ip)?.color ?? "#f97316"
                  return (
                    <circle key={`packet-${host.id}`} r="4" fill={color} filter="url(#flow-glow)">
                      <animateMotion
                        dur={`${3 / speed}s`}
                        begin={`${(index % 5) * 0.35}s`}
                        repeatCount="indefinite"
                        path={`M 300 ${sourceY} H 380 V ${rowY(index)} H 425`}
                      />
                    </circle>
                  )
                })}
              </svg>

              <div className="absolute left-[3%] top-1/2 w-[22%] -translate-y-1/2">
                <div className="rounded-2xl border border-rose-400/80 bg-white/85 p-4 text-slate-700 shadow-[0_16px_40px_-22px_rgba(244,63,94,.55)]">
                  <div className="flex items-center justify-between">
                    <Badge className="h-5 rounded-full bg-rose-500 px-2 text-[8px] uppercase tracking-wide text-white hover:bg-rose-500">
                      <AlertTriangle className="mr-1 h-3 w-3" /> Attacker Entity
                    </Badge>
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,.7)]" />
                  </div>
                  <div className="mx-auto mt-3 grid h-12 w-12 place-items-center rounded-2xl bg-rose-100 text-rose-500">
                    <ShieldCheck className="h-6 w-6" />
                  </div>
                  <p className="mt-2 text-center text-xs font-black uppercase tracking-wide text-slate-800">Attack Simulator</p>
                  <p className="mt-1 text-center text-[9px] leading-4 text-slate-500">Source addresses observed in IDS alerts</p>
                  <div className="mt-3 space-y-1.5 font-mono text-[9px]">
                    <div className="flex justify-between rounded-lg border border-rose-100 bg-rose-50 px-2 py-1.5 text-rose-700">
                      <span>External ({externalSourceCount})</span><span>{allAlerts.find((attack) => attack.origin_category === "external")?.attacker_ip ?? "—"}</span>
                    </div>
                    <div className="flex justify-between rounded-lg border border-amber-100 bg-amber-50 px-2 py-1.5 text-amber-700">
                      <span>Internal ({internalSourceCount})</span><span>{allAlerts.find((attack) => attack.origin_category === "internal")?.attacker_ip ?? "—"}</span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-1">
                    <span className="h-1.5 flex-1 rounded-full bg-gradient-to-r from-orange-500 via-fuchsia-500 to-violet-500" />
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                  </div>
                  <div className="mt-1 flex justify-between text-[8px] text-slate-500"><span>1. Recon</span><span>2. Exploit</span><span>3. Infiltrate</span></div>
                </div>
              </div>

              <div className="absolute left-[42%] right-[3%] top-6">
                <div className="space-y-3">
                  {hostCards.map((host) => (
                    <HostCard key={host.id} host={host} onSelect={(selected) => {
                      setSelectedHost(hosts.find((item) => item.id === selected.id) ?? selected)
                    }} />
                  ))}
                </div>
              </div>

              <div className="absolute bottom-2 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[9px] text-slate-500">
                <span className="inline-flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-orange-500" />Observed IDS flow · {filteredAlerts.length} matching alert{filteredAlerts.length === 1 ? "" : "s"}</span>
                <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />Updated {data ? formatTime(data.timestamp) : "—"} · {onlineCount}/{hosts.length} online · {attackedCount} alert targets</span>
              </div>
            </div>
          </div>
        )}
      </Card>

      <section aria-label="Recent network alerts" className="space-y-3">
        <div className="relative isolate overflow-hidden rounded-2xl border border-slate-800 bg-[linear-gradient(115deg,#101827_0%,#172b3b_55%,#123b3b_100%)] p-4 text-white shadow-[0_18px_40px_-24px_rgba(15,23,42,.75)] sm:p-5">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/[0.06]" />
          <div className="pointer-events-none absolute -right-7 -top-14 h-44 w-44 rounded-full border border-white/[0.07]" />
          <div className="pointer-events-none absolute bottom-0 right-[18%] h-24 w-24 rounded-full bg-teal-400/10 blur-3xl" />
          <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-200">
                <Activity className="h-3 w-3" /> Live intelligence feed
                {liveStream && <span className="ml-1 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />}
              </div>
              <h3 className="mt-2 text-lg font-extrabold tracking-tight sm:text-xl">Recent targeted alerts</h3>
              <p className="mt-1 max-w-lg text-[11px] leading-5 text-slate-300">
                IDS detections mapped to the hosts in your active lab.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:min-w-[220px]">
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 backdrop-blur-sm">
                <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-slate-400">Alerts</p>
                <p className="mt-1 text-xl font-black tabular-nums">{filteredAlerts.length}</p>
                <p className="text-[8px] text-slate-400">matching detections</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.06] px-3 py-2.5 backdrop-blur-sm">
                <p className="text-[8px] font-bold uppercase tracking-[0.12em] text-slate-400">Targets</p>
                <p className="mt-1 text-xl font-black tabular-nums">{uniqueAlertTargets}</p>
                <p className="text-[8px] text-slate-400">lab hosts observed</p>
              </div>
            </div>
          </div>
        </div>
        {filteredAlerts.length ? (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredAlerts.slice(0, 8).map((attack, index) => (
              <TargetedAlertCard
                key={`${attack.timestamp}-${attack.attack_type}-${index}`}
                attack={attack}
                index={index}
                hostname={hosts.find((host) => host.ip === attack.target_ip)?.hostname}
              />
            ))}
          </div>
        ) : (
          <Card className="flex flex-col items-center gap-2 rounded-2xl border-dashed p-8 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-100"><ShieldCheck className="h-5 w-5 text-slate-400" /></span>
            <p className="text-xs font-bold text-foreground">No matching alerts</p>
            <p className="text-[11px] text-muted-foreground">Try changing the source or attack-type filters.</p>
          </Card>
        )}
      </section>

      <Sheet open={selectedHost !== null} onOpenChange={(open) => { if (!open) setSelectedHost(null) }}>
        <SheetContent className="w-[min(92vw,28rem)] overflow-y-auto sm:w-[28rem]">
          {selectedHost && (
            <>
              <SheetHeader className="border-b border-border/70 pr-12">
                <SheetTitle className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-indigo-500" />
                  {selectedHost.hostname}
                  <Badge variant="outline" className={statusStyle(selectedHost.status)}>{selectedHost.status}</Badge>
                </SheetTitle>
                <SheetDescription>{selectedHost.ip} · {selectedHost.image}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-3">
                  <Card className="p-3"><p className="text-[10px] text-muted-foreground">Container</p><p className="mt-1 text-xs font-bold text-foreground">{selectedHost.container_status}</p></Card>
                  <Card className="p-3"><p className="text-[10px] text-muted-foreground">Targeted alerts</p><p className="mt-1 text-xs font-bold text-foreground">{selectedHost.total_attacks}</p></Card>
                </div>
                <div>
                  <p className="mb-2 text-xs font-extrabold text-foreground">Attack breakdown</p>
                  {Object.keys(selectedHost.attack_breakdown).length ? (
                    <div className="flex flex-wrap gap-2">
                      {Object.entries(selectedHost.attack_breakdown).map(([type, count]) => (
                        <Badge key={type} variant="outline">{data?.attack_types_config[type]?.label ?? type} · {count}</Badge>
                      ))}
                    </div>
                  ) : <p className="text-[11px] text-muted-foreground">No IDS alerts currently target this host.</p>}
                </div>
                <div>
                  <p className="mb-2 text-xs font-extrabold text-foreground">Latest alert details</p>
                  <div className="space-y-2">
                    {selectedHost.recent_attacks.length
                      ? selectedHost.recent_attacks.map((attack, index) => (
                          <AttackDetail key={`${attack.timestamp}-${attack.attack_type}-${index}`} attack={attack} />
                        ))
                      : <Card className="p-4 text-[11px] text-muted-foreground">No recent targeted alerts.</Card>}
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
