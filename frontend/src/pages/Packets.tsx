import { PageHero } from "@/components/PageHero"
import { PacketMonitorPanel } from "@/components/panels/PacketMonitorPanel"
import { useSystem } from "@/context/SystemContext"
import { usePacketStream } from "@/hooks/usePacketStream"
import { Activity } from "lucide-react"
import { type PacketStatus } from "@/types/packet"

export default function Packets() {
  const { running } = useSystem()
  const { packets, error, detectionsLoaded, total, loadedCount, loadingOlder, loadOlder } = usePacketStream(running)
  const counts = packets.reduce<Record<PacketStatus, number>>((summary, packet) => {
    summary[packet.status] += 1
    return summary
  }, { detected: 0, "not-detected": 0, unknown: 0 })

  return (
    <div className="page-wrap stagger">
      <PageHero
        icon={Activity}
        tone="blue"
        eyebrow="Real-time telemetry"
        title="Live Packet Monitor"
        description="Status counts cover loaded flows and use real ML predictions. No detector match is not proof of safety, and this monitor does not report blocking decisions."
        stats={[
          { label: "Suspicious (detected)", value: detectionsLoaded ? counts.detected.toLocaleString() : "—", accent: "text-amber-600 dark:text-amber-300" },
          { label: "No detection", value: detectionsLoaded ? counts["not-detected"].toLocaleString() : "—" },
          { label: "Blocked (not tracked)", value: "N/A", accent: "text-muted-foreground" },
          { label: "Total flows", value: total.toLocaleString() },
        ]}
      />
      <PacketMonitorPanel
        active={running}
        packets={packets}
        error={error}
        total={total}
        loadedCount={loadedCount}
        loadingOlder={loadingOlder}
        onLoadOlder={loadOlder}
      />
    </div>
  )
}
