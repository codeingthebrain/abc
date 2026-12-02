import { useState, useRef, useEffect, useCallback } from "react"
import { getAllAlerts, type AlertsResponse, type AlertData } from "@/services/api"
import { type Attack, type AttackType, type Severity } from "@/types/attack"

const MAX_ATTACKS = 40

// Map backend alert_type / detector names to UI AttackType
const attackTypeMap: Record<string, AttackType> = {
  // Exact alert_type values from backend
  "PORT_SCAN": "Port Scan",
  "SSH_BRUTEFORCE": "SSH Bruteforce",
  "BOTNET": "DDoS",
  "C2": "C2",
  "LATERAL_MOVEMENT": "Lateral Movement",
  // Partial-match fallbacks
  "port": "Port Scan",
  "scan": "Port Scan",
  "ssh": "SSH Bruteforce",
  "brute": "SSH Bruteforce",
  "ddos": "DDoS",
  "botnet": "DDoS",
  "malware": "C2",
  "c2": "C2",
  "lateral": "Lateral Movement",
}

// Deterministic severity derived from the REAL detector type (not random)
const severityByType: Record<AttackType, Severity> = {
  "C2": "critical",
  "DDoS": "high",
  "Lateral Movement": "high",
  "SSH Bruteforce": "medium",
  "Port Scan": "low",
}

const COMMON_PORTS = [22, 80, 443, 4444, 3389, 8080, 21]

function getAttackType(detectorName: string): AttackType | null {
  if (!detectorName) return null
  // Try exact match first
  if (attackTypeMap[detectorName]) return attackTypeMap[detectorName]
  // Then partial match
  const lower = detectorName.toLowerCase()
  for (const [key, value] of Object.entries(attackTypeMap)) {
    if (lower.includes(key.toLowerCase())) return value
  }
  // No random fallback: unclassifiable alerts are skipped upstream
  return null
}

/** Deterministic 0..1 value from a string (same input -> same output). */
function hashScore(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return ((h >>> 0) % 1000) / 1000
}

function isValidSeverity(value: string): value is Severity {
  return value === "critical" || value === "high" || value === "medium" || value === "low"
}

export function useAttackFeed(active: boolean, enabled = true) {
  const [attacks, setAttacks] = useState<Attack[]>([])
  const [error, setError] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!enabled) return

    let cancelled = false
    const fetchAttacks = async () => {
      try {
        const response = await getAllAlerts() as AlertsResponse
        if (cancelled) return
        const alerts = response.alerts || []

        const mapped: Attack[] = []
        alerts.forEach((alert: AlertData, index: number) => {
          const rawType = String(alert.alert_type || alert.type || alert.detector_name || "")
          const type = getAttackType(rawType)
          if (!type) return

          const id = String(alert.id ?? `${rawType}-${String(alert.timestamp ?? index)}-${index}`)
          const sourceIp = String(alert.attacker_ip || alert.source_ip || alert.src_ip || "0.0.0.0")
          const targetIp = String(alert.host_compromised || alert.target_ip || alert.dst_ip || "0.0.0.0")

          const rawPort = alert.port ?? alert.destination_port
          const port =
            rawPort !== undefined && rawPort !== null && String(rawPort) !== ""
              ? parseInt(String(rawPort), 10)
              : COMMON_PORTS[Math.floor(hashScore(id) * COMMON_PORTS.length)]

          const rawSeverity = String(alert.severity || "").toLowerCase()
          const severity: Severity = isValidSeverity(rawSeverity) ? rawSeverity : severityByType[type]

          mapped.push({
            id,
            type,
            severity,
            status: "active",
            timestamp: alert.timestamp
              ? new Date(String(alert.timestamp)).toLocaleTimeString()
              : new Date().toLocaleTimeString(),
            sourceIp,
            targetIp,
            port,
            acknowledged: false,
          })
        })

        setAttacks(mapped.slice(0, MAX_ATTACKS))
        setError(null)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to fetch alerts")
      }
    }

    void fetchAttacks()
    if (active) {
      intervalRef.current = setInterval(fetchAttacks, 4000)
    }

    return () => {
      cancelled = true
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [active, enabled])

  const acknowledge = useCallback((id: string) => {
    setAttacks((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)))
  }, [])

  return { attacks, error, acknowledge }
}
