export type PacketStatus = "detected" | "not-detected" | "unknown"
export type Protocol = "TCP" | "UDP" | "ICMP" | "HTTP" | "HTTPS" | "SSH" | "DNS"

export interface Packet {
  id: string
  flowIndex?: number
  timestamp: string
  sourceIp: string
  destinationIp: string
  sourcePort: number
  destinationPort: number
  protocol: Protocol
  detectorLabels: string[]
  status: PacketStatus
}