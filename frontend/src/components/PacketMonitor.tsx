import { memo } from "react"
import { cn } from "@/lib/utils"
import { type Packet, type PacketStatus } from "@/types/packet"
import { EmptyState } from "@/components/EmptyState"
import { Activity, CircleHelp, ShieldAlert } from "lucide-react"

interface PacketMonitorProps {
  packets: Packet[]
}

const statusIcons: Record<PacketStatus, typeof CircleHelp> = {
  detected: ShieldAlert,
  "not-detected": CircleHelp,
  unknown: CircleHelp,
}

const statusStyles: Record<PacketStatus, string> = {
  detected: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "not-detected": "border-border bg-muted/40 text-muted-foreground",
  unknown: "border-border bg-muted/40 text-muted-foreground",
}

const statusLabels: Record<PacketStatus, string> = {
  detected: "Suspicious",
  "not-detected": "No detection",
  unknown: "Unknown",
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        "whitespace-nowrap px-3 py-2.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground",
        className
      )}
    >
      {children}
    </th>
  )
}

function PacketMonitorComponent({ packets }: PacketMonitorProps) {
  if (packets.length === 0) {
    return (
      <EmptyState
        icon={Activity}
        title="No packet data yet"
        description="Start the system to see real-time network traffic decisions"
      />
    )
  }

  return (
    <div>
      <div className="rounded-xl border border-border/70 bg-particles">
        <table className="w-full text-xs">
          <thead className="sticky top-0 z-10 bg-card/95 backdrop-blur-sm">
            <tr className="border-b border-border/70 bg-gradient-to-r from-[#0FA4AF]/12 via-transparent to-violet-500/10 text-left">
              <Th>Time</Th>
              <Th>Source</Th>
              <Th>Destination</Th>
              <Th>Detector</Th>
              <Th className="text-right">Status</Th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {packets.map((pkt, i) => {
              const StatusIcon = statusIcons[pkt.status]
              return (
                <tr
                  key={pkt.id}
                  className={cn(
                    "border-b border-border/50 table-row-colorful",
                    i === 0 && "animate-in fade-in slide-in-from-top-1 duration-300"
                  )}
                >
                  <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground">{pkt.timestamp}</td>
                  <td className="px-3 py-2.5 font-semibold text-foreground">{pkt.sourceIp}</td>
                  <td className="px-3 py-2.5">
                    <span className="text-muted-foreground">→</span>{" "}
                    <span className="font-semibold text-foreground">{pkt.destinationIp}</span>
                  </td>
                  <td className="px-3 py-2.5 font-sans text-muted-foreground">
                    {pkt.detectorLabels.length > 0 ? pkt.detectorLabels.join(", ") : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-sans text-[11px] font-bold", statusStyles[pkt.status])}>
                      <StatusIcon className="h-3 w-3" />
                      {statusLabels[pkt.status]}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export const PacketMonitor = memo(PacketMonitorComponent)
