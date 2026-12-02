import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { PacketMonitor } from "@/components/PacketMonitor"
import { type Packet } from "@/types/packet"

interface PacketMonitorPanelProps {
  active: boolean
  packets: Packet[]
  error: string | null
  total: number
  loadedCount: number
  loadingOlder: boolean
  onLoadOlder: () => void
}

export function PacketMonitorPanel({ packets, error, total, loadedCount, loadingOlder, onLoadOlder }: PacketMonitorPanelProps) {
  return (
    <Card
      className="relative flex min-h-[420px] max-h-[72vh] flex-col overflow-hidden border-cyan-500/20 p-0 shadow-[0_24px_60px_-28px_rgba(2,132,199,.5)]"
      style={{ gap: 0 }}
    >
      <div
        className="relative min-h-0 flex-1 overflow-y-auto p-4"
        onScroll={(event) => {
          const element = event.currentTarget
          if (element.scrollHeight - element.scrollTop - element.clientHeight < 120) onLoadOlder()
        }}
      >
        {error && (
          <div className="mb-3 rounded-xl border border-destructive/30 bg-destructive/10 p-2.5 text-[12px] font-semibold text-destructive">
            {error}
          </div>
        )}
        <PacketMonitor packets={packets} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 px-4 py-3">
        <p className="text-xs text-muted-foreground">
          {total === 0 ? "No flows loaded" : `Loaded ${Math.min(loadedCount, total).toLocaleString()} of ${total.toLocaleString()} flows`}
        </p>
        <Button
          size="sm"
          variant="outline"
          onClick={onLoadOlder}
          disabled={loadingOlder || loadedCount >= total}
        >
          {loadingOlder ? "Loading flows…" : loadedCount >= total ? "All flows loaded" : "Load older flows"}
        </Button>
      </div>
    </Card>
  )
}
