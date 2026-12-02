import type { PipelineNode, PipelineCheckpoint } from "@/types/pipeline"

import { useState, useEffect, useRef, useCallback } from "react"
import { getPipelineStatus, getPipelineCheckpoints } from "@/services/api"

/**
 * Virtualizes the agent pipeline flow:
 * - Each agent transitions Pending -> Running -> Completed in sequence
 * - setInterval drives the progression (one agent per STAGE_DURATION_MS)
 * - Progress bar = (Completed + Running Agents / Total Agents) * 100,
 *   capped at 100%, updating dynamically during each agent's In Progress step
 * - Syncs with real backend checkpoints when available (real overrides virtual)
 * - Virtual AGENT_STAGES match the real IDS pipeline stages from ids_graph.py
 */
export function usePipelineWorkflow(active: boolean) {
  const AGENT_STAGES = [
    { id: "stage-1", label: "Host Planning", description: "Determining number of hosts to deploy", order: 1, agentName: "Agent 1 (Host Planner)", checkpoint: "ask_hosts" },
    { id: "stage-2", label: "Lab Deployer", description: "Running start-lab.sh + containerlab", order: 2, agentName: "Agent 2 (Lab Deployer)", checkpoint: "deploy_lab" },
    { id: "stage-3", label: "Traffic Capture", description: "Starting live traffic monitoring", order: 3, agentName: "Agent 3 (Traffic Capture)", checkpoint: "capture" },
    { id: "stage-4", label: "Attack & ML Runner", description: "Running Red-Team attacks + ML detectors", order: 4, agentName: "Agent 4 (Attack + ML)", checkpoint: "parallel" },
    { id: "stage-5", label: "Validator", description: "Comparing ground-truth results", order: 5, agentName: "Agent 5 (Validator)", checkpoint: "ground_truth" },
    { id: "stage-6", label: "Feedback", description: "Processing feedback and retraining", order: 6, agentName: "Agent 6 (Feedback)", checkpoint: "feedback_node" },
    { id: "stage-7", label: "Finalize", description: "Saving results and generating report", order: 7, agentName: "Agent 7 (Finalize)", checkpoint: "finalize" },
  ]

  const STAGE_DURATION_MS = 4000
  const [nodes, setNodes] = useState<PipelineNode[]>(() => AGENT_STAGES.map(({ checkpoint, ...s }) => ({ ...s, status: "pending" as const })))
  const [checkpoints, setCheckpoints] = useState<PipelineCheckpoint[]>([])
  const [error, setError] = useState<string | null>(null)

  const progressRef = useRef(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const hasRealDataRef = useRef(false)

  const initNodes = useCallback(() => AGENT_STAGES.map(({ checkpoint, ...s }) => ({ ...s, status: "pending" as const })), [])

  const syncWithBackend = useCallback(async () => {
    if (!active) return
    try {
      const rawStatus = (await getPipelineStatus().catch(() => null)) as { nodes?: Array<{ id: string; status: string; label?: string; description?: string; order?: number; agentName?: string }> } | null
      const rawCheckpoints = (await getPipelineCheckpoints().catch(() => null)) as { checkpoints?: PipelineCheckpoint[] } | null
      if (rawStatus?.nodes && rawStatus.nodes.length > 0) {
        const backendMap = new Map(rawStatus.nodes.map((n) => [n.id, n.status]))
        setNodes((prev) => prev.map((n) => { const bs = backendMap.get(n.id); if (bs === "completed" || bs === "running") return { ...n, status: bs as "completed" | "running" }; return n }))
        const completedFromBackend = rawStatus.nodes.filter((n) => n.status === "completed").length
        if (completedFromBackend > progressRef.current) {
          progressRef.current = completedFromBackend
          setNodes((prev) => prev.map((n, i) => i < completedFromBackend ? { ...n, status: "completed" as const } : n))
        }
      }
      if (rawCheckpoints?.checkpoints && rawCheckpoints.checkpoints.length > 0) {
        hasRealDataRef.current = true
        setCheckpoints(rawCheckpoints.checkpoints)
      }
    } catch {}
  }, [active])

  useEffect(() => {
    if (!active) {
      progressRef.current = 0; setNodes(initNodes()); setCheckpoints([]); setError(null)
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (pollRef.current) clearInterval(pollRef.current)
      return
    }
    progressRef.current = 0; setNodes(initNodes()); setCheckpoints([]); setError(null)
    hasRealDataRef.current = false
    intervalRef.current = setInterval(() => {
      // Stop virtual simulation once real backend data has arrived
      if (hasRealDataRef.current) return
      const current = progressRef.current, total = AGENT_STAGES.length
      if (current < total) {
        progressRef.current = current + 1
        setNodes((prev) => prev.map((n, i) => i < current ? { ...n, status: "completed" as const } : i === current ? { ...n, status: "running" as const } : n))
        const a = AGENT_STAGES[current - 1]
        if (a) setCheckpoints((prev) => [...prev, { time: new Date().toLocaleTimeString(), name: a.checkpoint, agent: a.agentName, status: "completed" as const, detail: `${a.description} — completed` }])
      }
    }, STAGE_DURATION_MS)
    pollRef.current = setInterval(syncWithBackend, 3000)
    syncWithBackend()
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); if (pollRef.current) clearInterval(pollRef.current) }
  }, [active, initNodes, syncWithBackend])

  return { nodes, checkpoints, error }
}
