import { useState, useRef, useCallback, useEffect } from "react"
import { getTrafficLive, getDetections, type TrafficRow } from "@/services/api"
import { type Packet, type Protocol } from "@/types/packet"

const PAGE_SIZE = 250

function flowKey(sourceIp: string, destinationIp: string, destinationPort: string | number) {
  return `${sourceIp.trim()}|${destinationIp.trim()}|${String(destinationPort).trim()}`
}

function mergePackets(existing: Packet[], incoming: Packet[]) {
  const byId = new Map(existing.map((packet) => [packet.id, packet]))
  for (const packet of incoming) byId.set(packet.id, packet)
  return [...byId.values()].sort((a, b) => (b.flowIndex ?? 0) - (a.flowIndex ?? 0))
}

export function usePacketStream(active: boolean) {
  const [packets, setPackets] = useState<Packet[]>([])
  const [total, setTotal] = useState(0)
  const [loadedCount, setLoadedCount] = useState(0)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [trafficError, setTrafficError] = useState<string | null>(null)
  const [detectionError, setDetectionError] = useState<string | null>(null)
  const [detectionsLoaded, setDetectionsLoaded] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const detectionsRef = useRef<Map<string, string[]>>(new Map())
  const detectionsLoadedRef = useRef(false)
  const totalRef = useRef(0)
  const loadingOlderRef = useRef(false)

  // Match captured flows against the detector prediction records.
  const loadDetections = useCallback(async () => {
    try {
      const res = await getDetections()
      const map = new Map<string, string[]>()
      for (const d of res.detections) {
        const src = String(d.src_ip || "")
        const dst = String(d.dst_ip || "")
        const port = String(d.port || "")
        if (!src || !dst || !port) continue
        const key = flowKey(src, dst, port)
        const labels = map.get(key) ?? []
        const label = d.label || d.detector
        if (label && !labels.includes(label)) labels.push(label)
        map.set(key, labels)
      }
      detectionsRef.current = map
      detectionsLoadedRef.current = true
      setDetectionsLoaded(true)
      setDetectionError(null)
    } catch (err) {
      setDetectionError(err instanceof Error ? err.message : "Failed to fetch ML detections")
    }
  }, [])

  const toPackets = useCallback((rows: TrafficRow[]) => rows.map((row, index) => {
    const protocol = String(row["Protocol"] || row["protocol"] || "TCP").toUpperCase() as Protocol
    const sourceIp = String(row["Source IP"] || row["src_ip"] || "0.0.0.0")
    const destinationIp = String(row["Destination IP"] || row["dst_ip"] || "0.0.0.0")
    const sourcePort = parseInt(String(row["Source Port"] || row["src_port"] || "0"), 10)
    const destinationPort = parseInt(String(row["Destination Port"] || row["port"] || "0"), 10)
    const flowIndexValue = Number(row["_flow_index"])
    const flowIndex = Number.isInteger(flowIndexValue) ? flowIndexValue : undefined

    const detectorLabels = detectionsRef.current.get(flowKey(sourceIp, destinationIp, destinationPort)) ?? []

    return {
      id: flowIndex === undefined
        ? `${sourceIp}-${destinationIp}-${destinationPort}-${index}`
        : `flow-${flowIndex}`,
      flowIndex,
      timestamp: String(row["Timestamp"] || row["timestamp"] || row["Flow Start"] || "—"),
      sourceIp,
      destinationIp,
      sourcePort,
      destinationPort,
      protocol,
      detectorLabels,
      status: detectorLabels.length > 0 ? "detected" as const : detectionsLoadedRef.current ? "not-detected" as const : "unknown" as const,
    }
  }), [])

  const fetchLatest = useCallback(async () => {
    try {
      const response = await getTrafficLive(0, PAGE_SIZE)
      const latestPackets = toPackets(response.rows || [])
      const previousTotal = totalRef.current
      totalRef.current = response.total
      setTotal(response.total)

      if (response.total < previousTotal) {
        setPackets(latestPackets)
        setLoadedCount(latestPackets.length)
      } else {
        setPackets((previous) => mergePackets(previous, latestPackets))
        setLoadedCount((previous) => Math.min(response.total, Math.max(response.showing, previous + response.total - previousTotal)))
      }
      setTrafficError(null)
    } catch (err) {
      setTrafficError(err instanceof Error ? err.message : "Failed to fetch traffic data")
    }
  }, [toPackets])

  useEffect(() => {
    const initialLoad = setTimeout(() => {
      void loadDetections().then(fetchLatest)
    }, 0)

    if (active) {
      intervalRef.current = setInterval(() => {
        void loadDetections().then(fetchLatest)
      }, 2000)
    }

    return () => {
      clearTimeout(initialLoad)
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [active, fetchLatest, loadDetections])

  const loadOlder = useCallback(async () => {
    if (loadingOlderRef.current || loadedCount >= total) return
    loadingOlderRef.current = true
    setLoadingOlder(true)
    try {
      if (!detectionsLoadedRef.current) await loadDetections()
      const response = await getTrafficLive(loadedCount, PAGE_SIZE)
      const olderPackets = toPackets(response.rows || [])
      setPackets((previous) => mergePackets(previous, olderPackets))
      setTotal(response.total)
      if (olderPackets.length > 0) {
        const oldestFlowIndex = Math.min(...olderPackets.map((packet) => packet.flowIndex ?? Number.MAX_SAFE_INTEGER))
        setLoadedCount(Math.max(loadedCount, response.total - oldestFlowIndex))
      } else {
        setLoadedCount(response.total)
      }
      setTrafficError(null)
    } catch (err) {
      setTrafficError(err instanceof Error ? err.message : "Failed to load older flows")
    } finally {
      loadingOlderRef.current = false
      setLoadingOlder(false)
    }
  }, [loadedCount, total, toPackets, loadDetections])

  return {
    packets,
    error: trafficError ?? detectionError,
    detectionsLoaded,
    total,
    loadedCount,
    loadingOlder,
    loadOlder,
  }
}