export type PipelineStageStatus = "pending" | "running" | "completed" | "failed"

export interface PipelineNode {
  id: string
  label: string
  description: string
  order: number
  status: PipelineStageStatus
  agentName: string
}

export interface PipelineCheckpoint {
  time: string
  name: string
  agent: string
  status: PipelineStageStatus
  detail: string
}
