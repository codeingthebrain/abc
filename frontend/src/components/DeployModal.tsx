import { useMemo, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Sparkles,
  Minus,
  Plus,
  Monitor,
  Loader2,
  Rocket,
  Network,
  Zap,
  Globe,
} from "lucide-react"
import { type NetworkConfig } from "@/types/network"
import { toast } from "sonner"

interface DeployModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onDeploy: (config: NetworkConfig) => void
  deploying: boolean
}

const PRESETS = [
  { label: "Mini lab", hosts: 5, hint: "quick demo" },
  { label: "Standard", hosts: 10, hint: "recommended" },
  { label: "Enterprise", hosts: 25, hint: "heavy load" },
] as const

export function DeployModal({ open, onOpenChange, onDeploy, deploying }: DeployModalProps) {
  const [config, setConfig] = useState<NetworkConfig>({
    dmzServers: 0,
    internalHosts: 10,
    dnsServers: 0,
    dhcpServers: 0,
  })

  const MIN_HOSTS = 1
  const MAX_HOSTS = 50

  const update = (delta: number) => {
    setConfig((prev) => ({
      ...prev,
      internalHosts: Math.min(MAX_HOSTS, Math.max(MIN_HOSTS, prev.internalHosts + delta)),
    }))
  }

  const setHosts = (hosts: number) => {
    setConfig((prev) => ({
      ...prev,
      internalHosts: Math.min(MAX_HOSTS, Math.max(MIN_HOSTS, hosts)),
    }))
  }

  const totalNodes = config.internalHosts

  // Stable topology preview dots driven by host count
  const previewDots = useMemo(
    () => Array.from({ length: Math.min(totalNodes, 18) }, (_, i) => i),
    [totalNodes]
  )

  const handleDeploy = () => {
    if (totalNodes === 0) {
      toast.error("Invalid configuration", { description: "At least one node is required to deploy." })
      return
    }
    onDeploy(config)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border border-cyan-200/50 bg-white p-0 shadow-[0_32px_90px_-24px_rgba(15,164,175,.55)] sm:max-w-lg dark:border-white/10 dark:bg-[#0b1e1c]">
        {/* ── vibrant header ── */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0FA4AF] via-[#0b6f77] to-[#134e4a] px-6 pb-5 pt-6 text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "radial-gradient(circle at 15% 20%, rgba(255,255,255,.35) 0, transparent 30%), radial-gradient(circle at 85% 15%, rgba(255,255,255,.25) 0, transparent 28%), radial-gradient(circle at 70% 90%, rgba(0,0,0,.25) 0, transparent 35%)",
            }}
          />
          <div className="pipe-shimmer pointer-events-none absolute inset-0 opacity-40" />
          <div className="relative flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/15 shadow-lg ring-1 ring-white/30 backdrop-blur-md">
              <Rocket className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="flex flex-wrap items-center gap-2 text-lg font-black tracking-tight text-white">
                Deploy Cyber Range
                <span className="flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest ring-1 ring-white/30">
                  <Sparkles className="h-3 w-3" /> Live lab
                </span>
              </DialogTitle>
              <DialogDescription className="mt-0.5 text-[13px] font-medium text-cyan-50/90">
                Spin up the emulated enterprise network — gateway, hosts & SIEM wired automatically.
              </DialogDescription>
            </div>
          </div>

          {/* live topology strip */}
          <div className="relative mt-4 flex items-center gap-2 rounded-2xl bg-black/25 p-3 ring-1 ring-white/20 backdrop-blur-md">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
              <Globe className="h-4 w-4" />
            </span>
            <div className="flex flex-1 items-center gap-1 overflow-hidden">
              {previewDots.map((i) => (
                <span
                  key={i}
                  className="h-2.5 w-2.5 shrink-0 rounded-full bg-gradient-to-br from-emerald-300 to-cyan-200 shadow-[0_0_10px_rgba(52,211,153,.9)]"
                  title={`host-${i + 1}`}
                />
              ))}
              {totalNodes > 18 && (
                <span className="ml-1 shrink-0 rounded-full bg-white/20 px-2 py-0.5 font-mono text-[10px] font-bold">
                  +{totalNodes - 18}
                </span>
              )}
            </div>
            <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-400/20 px-2.5 py-1 text-[11px] font-extrabold ring-1 ring-emerald-200/40">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
              {totalNodes} nodes
            </span>
          </div>
        </div>

        {/* ── body ── */}
        <div className="space-y-4 px-6 py-5">
          <DialogHeader className="sr-only">
            <DialogTitle>Network Configuration</DialogTitle>
            <DialogDescription>Set the topology before deploying.</DialogDescription>
          </DialogHeader>

          <div>
            <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-muted-foreground">
              Quick presets
            </p>
            <div className="grid grid-cols-3 gap-2">
              {PRESETS.map((p) => {
                const active = totalNodes === p.hosts
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setHosts(p.hosts)}
                    className={cn(
                      "rounded-2xl border p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5",
                      active
                        ? "border-[#0FA4AF] bg-gradient-to-br from-[#0FA4AF]/15 to-cyan-500/10 shadow-[0_14px_30px_-16px_rgba(15,164,175,.7)]"
                        : "border-border/70 bg-muted/40 hover:border-[#0FA4AF]/50 hover:bg-[#0FA4AF]/5"
                    )}
                  >
                    <p className={cn("text-[13px] font-extrabold", active ? "text-[#0b6f77] dark:text-cyan-300" : "text-foreground")}>
                      {p.label}
                    </p>
                    <p className="font-mono text-[11px] font-bold text-muted-foreground">
                      {p.hosts} hosts · {p.hint}
                    </p>
                  </button>
                )
              })}
            </div>
          </div>
          {/* hosts stepper card */}
          <div className="relative overflow-hidden rounded-2xl border border-[#0FA4AF]/25 bg-gradient-to-br from-[#0FA4AF]/10 via-card to-violet-500/10 p-4 shadow-sm">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0FA4AF] via-cyan-400 to-violet-500" />
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#0FA4AF] to-[#0b6f77] text-white shadow-[0_12px_28px_-12px_rgba(15,164,175,.9)]">
                  <Monitor className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-foreground">Internal Hosts</p>
                  <p className="max-w-[230px] text-xs text-muted-foreground">
                    Blue-team clients · gateway <span className="font-mono">10.10.10.0/24</span> → SIEM
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-9 w-9 rounded-xl border-[#0FA4AF]/30 hover:border-[#0FA4AF] hover:bg-[#0FA4AF]/10"
                  disabled={config.internalHosts <= MIN_HOSTS}
                  onClick={() => update(-1)}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-10 text-center font-mono text-xl font-black tabular-nums text-[#0b6f77] dark:text-cyan-300">{config.internalHosts}</span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  className="h-9 w-9 rounded-xl border-[#0FA4AF]/30 hover:border-[#0FA4AF] hover:bg-[#0FA4AF]/10"
                  disabled={config.internalHosts >= MAX_HOSTS}
                  onClick={() => update(1)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>
            <input
              type="range"
              min={MIN_HOSTS}
              max={MAX_HOSTS}
              value={config.internalHosts}
              onChange={(e) => setHosts(Number(e.target.value))}
              className="mt-3 w-full accent-[#0FA4AF]"
              aria-label="Internal hosts"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] font-bold text-muted-foreground">
              <span>{MIN_HOSTS} min</span>
              <span>{MAX_HOSTS} max</span>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-[#0FA4AF]/10 to-violet-500/10 px-3.5 py-2.5 text-[12px] font-semibold text-muted-foreground ring-1 ring-[#0FA4AF]/20">
            <Zap className="h-4 w-4 shrink-0 text-[#0FA4AF]" />
            <span>
              Deploying <span className="font-mono font-black text-foreground">{totalNodes} hosts</span> + gateway + SIEM ·{" "}
              <Network className="inline h-3.5 w-3.5 text-[#0FA4AF]" /> pipeline auto-starts after lab is up
            </span>
          </div>
        </div>

        <DialogFooter className="gap-2 border-t border-border/60 bg-muted/40 px-6 py-4 sm:flex-row">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={deploying} className="w-full rounded-xl sm:w-auto">
            Cancel
          </Button>
          <Button
            onClick={handleDeploy}
            disabled={deploying}
            className="w-full gap-1.5 rounded-xl bg-gradient-to-r from-[#0FA4AF] to-[#0b6f77] font-extrabold text-white shadow-[0_16px_36px_-14px_rgba(15,164,175,.8)] transition-transform hover:-translate-y-0.5 hover:brightness-110 sm:w-auto"
          >
            {deploying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Rocket className="h-4 w-4" />}
            {deploying ? "Deploying…" : `Deploy ${totalNodes} Nodes`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}