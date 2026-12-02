import { createContext, useContext, useState, useCallback, useRef, useEffect, type ReactNode } from "react"
import { useSystemStatus } from "@/hooks/useSystemStatus"
import { getPipelineCheckpoints, startIDS, startVaptScan, stopIDS, stopLab as stopLabApi } from "@/services/api"

interface PipelineNode {
  id: string
  label: string
  description: string
  order: number
  status: "pending" | "running" | "completed" | "failed"
  agentName: string
}

interface PipelineCheckpoint {
  time: string
  name: string
  agent: string
  status: "pending" | "running" | "completed" | "failed"
  detail: string
}

type SystemState = ReturnType<typeof useSystemStatus>["state"]

interface SystemContextValue {
  state: SystemState
  networkConfig: { dmzServers: number; internalHosts: number; dnsServers: number; dhcpServers: number } | null
  running: boolean
  workflowActive: boolean
  pipelineNodes: PipelineNode[]
  checkpoints: PipelineCheckpoint[]
  pipelineError: string | null
  vaptScanError: string | null
  modalOpen: boolean
  setModalOpen: (open: boolean) => void
  handleStop: () => void
  handleClean: () => void
  handleDeploy: (config: { dmzServers: number; internalHosts: number; dnsServers: number; dhcpServers: number }) => void
  handleDeployClick: () => void
  cancel: () => void
}

const SystemContext = createContext<SystemContextValue | null>(null)

export function SystemProvider({ children }: { children: ReactNode }) {
  const {
    state, error, clean, cancel, deployLab, stopLab, deployStart, deployFail, deployFinish
  } = useSystemStatus()
  const [modalOpen, setModalOpen] = useState(false)
  const [networkConfig, setNetworkConfig] = useState<{ dmzServers: number; internalHosts: number; dnsServers: number; dhcpServers: number } | null>(null)
  const running = state === "running"
  const [pipelineNodes, setPipelineNodes] = useState<PipelineNode[]>([])
  const [checkpoints, setCheckpoints] = useState<PipelineCheckpoint[]>([])
  const [pipelineError, setPipelineError] = useState<string | null>(null)
  const [vaptScanError, setVaptScanError] = useState<string | null>(null)

  const pipelineNodesExist = pipelineNodes.some((n) => n.status !== "pending")
  const workflowActive = state !== "idle" || pipelineNodesExist

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const stoppedRef = useRef(false)
  const deployInProgressRef = useRef(false)

  // 7-agent sequential workflow matching the IDS pipeline nodes
  const AGENT_STAGES: Omit<PipelineNode, "status">[] = [
    { id: "stage-1", label: "Host Planning", description: "Determining number of hosts to deploy", order: 1, agentName: "Agent 1 (Host Planner)" },
    { id: "stage-2", label: "Lab Deployer", description: "Running start-lab.sh + containerlab", order: 2, agentName: "Agent 2 (Lab Deployer)" },
    { id: "stage-3", label: "Traffic Capture", description: "Starting live traffic monitoring", order: 3, agentName: "Agent 3 (Traffic Capture)" },
    { id: "stage-4", label: "Attack + ML Runner", description: "Running Red-Team attacks + ML detectors", order: 4, agentName: "Agent 4 (Attack + ML)" },
    { id: "stage-5", label: "Validator", description: "Comparing ground truth vs predictions", order: 5, agentName: "Agent 5 (Validator)" },
    { id: "stage-6", label: "Feedback Controller", description: "Detecting misses, triggering retraining", order: 6, agentName: "Agent 6 (Feedback)" },
    { id: "stage-7", label: "Coordinator", description: "Finalizing pipeline and writing results", order: 7, agentName: "Agent 7 (Coordinator)" },
  ]

  const initNodes = useCallback(() => AGENT_STAGES.map((s) => ({ ...s, status: "pending" as const })), [])

  // Map backend checkpoint names to pipeline stage indices
  const CHECKPOINT_TO_STAGE: Record<string, number> = {
    ask_hosts: 0,
    blueprint: 1,
    deploy_lab: 1,
    containerlab: 1,
    capture: 2,
    start_capture: 2,
    live_csv: 2,
    attack: 3,
    parallel: 3,
    parallel_attack_ml: 3,
    ground_truth: 4,
    feedback_node: 5,
    finalize: 6,
  }

  // Sync pipeline state from real backend checkpoints (for event log streaming and stage progression)
  const syncWithBackend = useCallback(async () => {
    try {
      const raw = (await getPipelineCheckpoints().catch(() => null)) as {
        checkpoints?: Array<{ time: string; name: string; status: string; detail: string }>
      } | null
      if (!raw?.checkpoints) return
      
      const stageStatusMap = new Map<number, "completed" | "failed" | "running">()
      const newCheckpoints: PipelineCheckpoint[] = []

      for (const cp of raw.checkpoints) {
        let stageIdx = CHECKPOINT_TO_STAGE[cp.name]
        if (stageIdx === undefined && cp.name.startsWith("detector:")) {
          stageIdx = 3
        }

        const status = cp.status === "FAIL" ? "failed" : "completed"
        if (stageIdx !== undefined) {
          const existing = stageStatusMap.get(stageIdx)
          if (!existing || status === "failed") {
            stageStatusMap.set(stageIdx, status as "completed" | "failed")
          }
        }

        newCheckpoints.push({
          time: cp.time,
          name: cp.name,
          agent: cp.name, 
          status: status as "completed" | "failed",
          detail: cp.detail || `${cp.name} — ${cp.status}`,
        })
      }

      // Automatically advance pipeline stages based on real backend logs
      let newRunningStage: PipelineNode | null = null

      setPipelineNodes((prev) => {
        const updated = [...prev]
        let highestCompleted = -1

        for (let idx = 0; idx < updated.length; idx++) {
          const backendStatus = stageStatusMap.get(idx)
          // Always track the highest completed stage from either backend or our local state
          if (backendStatus === "completed" || updated[idx].status === "completed") {
            highestCompleted = idx
          }
          if (backendStatus) {
            updated[idx] = { ...updated[idx], status: backendStatus }
          }
        }

        // Mark the stage immediately following the highest completed stage as running (if any)
        if (highestCompleted >= 1 && highestCompleted < updated.length - 1) {
          const nextIdx = highestCompleted + 1
          if (updated[nextIdx].status === "pending") {
             updated[nextIdx] = { ...updated[nextIdx], status: "running" }
             newRunningStage = updated[nextIdx] // capture to add to log
          }
        }
        
        return updated
      })

      setCheckpoints((prev) => {
        const merged = [...newCheckpoints.reverse()]
        
        // If we just transitioned a new stage to running, inject a local running checkpoint
        if (newRunningStage) {
          merged.unshift({
            time: new Date().toLocaleTimeString(),
            name: newRunningStage.id,
            agent: newRunningStage.agentName,
            status: "running",
            detail: `Starting ${newRunningStage.label}...`
          })
        }

        for (const cp of prev) {
          if (!merged.find((m) => m.time === cp.time && m.detail === cp.detail)) {
            merged.push(cp)
          }
        }
        return merged.slice(0, 50)
      })
    } catch {
      // Ignore polling errors
    }
  }, [])

  useEffect(() => {
    if (workflowActive && !pollRef.current) {
      pollRef.current = setInterval(syncWithBackend, 2000)
    } else if (!workflowActive && pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
    return () => {
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
    }
  }, [workflowActive, syncWithBackend])

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

  const setNodeStatus = (index: number, status: PipelineNode["status"]) => {
    setPipelineNodes(prev => prev.map((n, i) => i === index ? { ...n, status } : n))
  }

  const addLocalCheckpoint = (name: string, agent: string, status: PipelineCheckpoint["status"], detail: string) => {
    setCheckpoints(prev => [{
      time: new Date().toLocaleTimeString(),
      name,
      agent,
      status,
      detail
    }, ...prev].slice(0, 50))
  }

  const handleDeploy = useCallback(async (config: { dmzServers: number; internalHosts: number; dnsServers: number; dhcpServers: number }) => {
    if (deployInProgressRef.current) return
    deployInProgressRef.current = true
    stoppedRef.current = false
    setNetworkConfig(config)
    setModalOpen(false)
    setPipelineError(null)
    setVaptScanError(null)
    deployStart() // Sets system state to deploying

    // Reset nodes to pending
    setPipelineNodes(initNodes())
    setCheckpoints([])

    const hosts = Math.max(1, Math.min(50, config.internalHosts || 5))

    try {
      // ==========================================
      // Stage 0: Host Planning (Demo)
      // ==========================================
      if (stoppedRef.current) return
      setNodeStatus(0, "running")
      addLocalCheckpoint("Host Planning", "Agent 1 (Host Planner)", "running", "Determining number of hosts to deploy")
      await delay(2000)
      if (stoppedRef.current) return
      setNodeStatus(0, "completed")
      addLocalCheckpoint("Host Planning", "Agent 1 (Host Planner)", "completed", `Deploying ${hosts} host(s)`)

      // ==========================================
      // Stage 1: Lab Deployer (Real Deployment)
      // ==========================================
      if (stoppedRef.current) return
      setNodeStatus(1, "running")
      addLocalCheckpoint("Lab Deployer", "Agent 2 (Lab Deployer)", "running", "Running start-lab.sh + containerlab")
      
      const res = await deployLab(hosts) as any
      if (stoppedRef.current) return
      
      if (!res.ok) {
        throw new Error(res.stderr || res.error || "Lab deployment failed")
      }
      setNodeStatus(1, "completed")
      addLocalCheckpoint("Lab Deployer", "Agent 2 (Lab Deployer)", "completed", res.stdout || "Lab deployment successful")
      deployFinish(res.stdout || "") // Sets system state to running

      // ==========================================
      // Stage 2+: Trigger Real Orchestration Backend
      // ==========================================
      if (stoppedRef.current) return
      
      // Start the real IDS orchestration in the background
      const idsRes = await startIDS(hosts)
      if (stoppedRef.current) return
      
      if (!idsRes.ok) {
         throw new Error(idsRes.stderr || idsRes.error || "Failed to start orchestration")
      }

      try {
        await startVaptScan("IDS deployment assessment")
        addLocalCheckpoint(
          "VAPT Assessment",
          "VAPT Scanner",
          "running",
          `Starting scan-only assessment for the ${hosts} deployed IDS host(s)`
        )
      } catch (scanError: unknown) {
        const message =
          scanError instanceof Error
            ? scanError.message
            : scanError && typeof scanError === "object" && "message" in scanError && typeof scanError.message === "string"
              ? scanError.message
              : "Unable to start the VAPT assessment."
        setVaptScanError(message)
        addLocalCheckpoint("VAPT Assessment", "VAPT Scanner", "failed", message)
      }

      // Mark stage 2 as running so UI immediately shows progression,
      // the syncWithBackend polling loop will take over from here and advance
      // the stages naturally based on real backend logs!
      setNodeStatus(2, "running")
      addLocalCheckpoint("Coordinator", "System", "running", "Starting IDS orchestration pipeline")

    } catch (e: unknown) {
      if (stoppedRef.current) return
      const errMsg = (e as Error).message || "Workflow failed"
      setPipelineError(errMsg)
      deployFail(errMsg)
      // Find the running node and mark it as failed
      setPipelineNodes(prev => prev.map(n => n.status === "running" ? { ...n, status: "failed" } : n))
      addLocalCheckpoint("Error", "System", "failed", errMsg)
    } finally {
      deployInProgressRef.current = false
    }
  }, [deployLab, initNodes, deployStart, deployFail, deployFinish])

  const handleStop = useCallback(async () => {
    stoppedRef.current = true
    deployInProgressRef.current = false
    
    // Convert running node to pending/failed visual state
    setPipelineNodes(prev => prev.map(n => n.status === "running" ? { ...n, status: "pending" } : n))
    
    try {
      // Use the API functions to stop explicitly
      await stopIDS()
      await stopLabApi()
      // Let the useSystemStatus hook know to clean up its state
      stopLab() 
    } catch (e) {
      setPipelineError((e as Error).message || "Failed to stop")
    } finally {
      setNetworkConfig(null)
      if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null }
    }
  }, [stopLab])

  useEffect(() => {
    if (error) setPipelineError(error)
  }, [error])

  const value: SystemContextValue = {
    state, networkConfig, running, workflowActive, pipelineNodes, checkpoints, pipelineError, vaptScanError, modalOpen, setModalOpen,
    handleStop, handleClean: clean, handleDeploy,
    handleDeployClick: () => setModalOpen(true), cancel,
  }
  return <SystemContext.Provider value={value}>{children}</SystemContext.Provider>
}

export function useSystem(): SystemContextValue {
  const ctx = useContext(SystemContext)
  if (!ctx) throw new Error("useSystem must be used within SystemProvider")
  return ctx
}
