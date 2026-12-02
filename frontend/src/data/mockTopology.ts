import { type NetworkConfig, type NetworkNode } from "@/types/network"

export function buildTopologyNodes(config: NetworkConfig): NetworkNode[] {
  const nodes: NetworkNode[] = []

  // Internal block at the top
  nodes.push({
    id: "internal",
    label: "INTERNAL",
    type: "internal",
    status: "online",
    detail: "Internal network segment",
  })

  // Dynamic host blocks based on configured internal hosts
  const hostCount = Math.max(1, config.internalHosts || 1)
  for (let i = 1; i <= hostCount; i++) {
    nodes.push({
      id: `host-${i}`,
      label: `Host ${i}`,
      type: "host",
      status: "online",
      detail: `Internal host ${i} (10.10.10.${10 + i})`,
    })
  }

  return nodes
}