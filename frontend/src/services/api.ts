/**
 * API Client Service
 * Centralized API communication layer for all backend requests
 */

// API Response Types
export interface AgentMessage {
  time: string
  text: string
  type: string
  status: string
}

export interface AgentMessagesResponse {
  total: number
  messages: AgentMessage[]
}

export interface TrafficRow {
  "Source IP"?: string
  "Destination IP"?: string
  "Source Port"?: string
  "Destination Port"?: string
  "Protocol"?: string
  [key: string]: unknown
}

export interface TrafficLiveResponse {
  total: number
  showing: number
  offset: number
  rows: TrafficRow[]
}

export interface TrafficSummaryResponse {
  total_rows: number
  capture_last_modified: string
  detection_results_available: boolean
  detection_updated_at: string | null
  predicted_scan_flows: number | null
  alerts_generated: number | null
  prediction_rows: number | null
  file_size_kb: number
  last_modified: string
  unique_src_ips: number
  unique_dst_ips: number
  top_ports: Array<{ port: string; count: number }>
}

export interface AlertData {
  id?: string | number
  type?: string
  detector_name?: string
  severity?: string
  source_ip?: string
  src_ip?: string
  target_ip?: string
  dst_ip?: string
  port?: string | number
  destination_port?: string | number
  [key: string]: unknown
}

export interface AlertsResponse {
  total: number
  alerts: AlertData[]
}

export interface NetworkMapAttack {
  timestamp: string
  attack_type: string
  label: string
  color: string
  severity: string
  attacker_ip: string
  target_ip: string
  origin_category?: "internal" | "external"
  message: string
}

export interface NetworkMapHost {
  id: string
  hostname: string
  ip: string
  image: string
  status: "online" | "attacked" | "offline"
  is_running: boolean
  container_status: string
  total_attacks: number
  attack_breakdown: Record<string, number>
  recent_attacks: NetworkMapAttack[]
}

export interface NetworkMapPayload {
  timestamp: string
  internet_node: { id: string; name: string; ip: string; status: string }
  sniffer_node: {
    id: string
    name: string
    interface: string
    mode: string
    status: string
    packets_captured: number
  }
  nids_node: { id: string; name: string; status: string; detectors_active: number; total_alerts: number }
  hosts: NetworkMapHost[]
  attack_types_config: Record<string, { color: string; label: string; severity: string }>
  recent_alerts: NetworkMapAttack[]
}

export interface DetectorMetrics {
  name: string
  precision: number
  recall: number
  f1: number
  accuracy?: number
  tp?: number
  fp?: number
  fn?: number
  tn?: number
  pred_count?: number
  gt_count?: number
  evaluated_targets?: number
}

export interface MetricsResponse {
  timestamp?: string
  data_updated_at?: string | null
  evaluation_unit?: string
  scope?: string
  overall?: {
    avg_precision: number
    avg_recall: number
    avg_f1: number
    avg_accuracy?: number | null
    total_tp: number
    total_fp: number
    total_fn: number
    total_tn?: number
    total_gt?: number
    total_pred?: number
  }
  per_detector?: DetectorMetrics[]
  source?: string
}

export interface VaptVulnerability {
  cve?: string
  cvss?: number
  severity?: string
  nvd_link?: string
}

export interface VaptService {
  port?: string | number
  protocol?: string
  service?: string
  product?: string
  version?: string
  cpe?: string
  status?: string
  mitre_attack?: {
    tactic?: string
    tactic_id?: string
  }
  mitre_attack_next?: {
    tactic?: string
    tactic_id?: string
    technique?: string
    technique_id?: string
  }
  exploit?: {
    status?: string | null
    module?: string | null
    result?: string
  }
  vulnerability?: VaptVulnerability | null
}

export interface VaptHost {
  ip: string
  open_ports?: number
  vulnerabilities?: number
  services?: VaptService[]
}

export interface VaptReport {
  scan_name?: string
  target?: string
  scan_time?: string
  total_hosts?: number
  deployed_host_count?: number
  hosts?: VaptHost[]
}

export interface VaptScanLaunch {
  status: "running"
  scan_id: string
}

export interface VaptScanStatus {
  status: "idle" | "running" | "completed" | "failed"
  scan_id?: string
  scan_name?: string
  target?: string
  error?: string
  details?: string
  report?: VaptReport
}

export interface TrainingPoint {
  cycle: number
  reward: number
  accuracy: number
  loss: number
  timestamp?: string
}

export interface RLTrainingResponse {
  points: TrainingPoint[]
  latest: TrainingPoint | null
  source?: string
}

export interface ApiError {
  message: string
  status?: number
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

/**
 * Generic fetch wrapper with error handling and base URL
 */
async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      ...options,
      credentials: "include", // Include cookies for cross-origin requests
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({})) as Record<string, unknown>;
      throw {
        message: (errorData.error as string) || `HTTP ${response.status}`,
        status: response.status,
      } as ApiError;
    }

    return response.json() as Promise<T>;
  } catch (error) {
    if (error instanceof Error) {
      throw {
        message: error.message,
      } as ApiError;
    }
    throw error;
  }
}

/**
 * Pipeline Status APIs
 */
export async function getPipelineStatus() {
  return apiFetch("/api/status");
}

export async function getPipelineCheckpoints() {
  return apiFetch("/api/pipeline/checkpoints");
}

/**
 * Agent Communication APIs
 */
export async function getAgentMessages(): Promise<AgentMessagesResponse> {
  return apiFetch("/api/agent/messages");
}

export async function getAgentNodes() {
  return apiFetch("/api/agent/nodes");
}

/**
 * Alerts APIs
 */
export async function getAllAlerts(): Promise<AlertsResponse> {
  return apiFetch("/api/alerts");
}

export async function getAlertsByDetector(detectorName: string) {
  return apiFetch(`/api/alerts/${encodeURIComponent(detectorName)}`);
}

export async function getNetworkMapData(): Promise<NetworkMapPayload> {
  return apiFetch("/api/network/map-data");
}

/**
 * ML Predictions APIs
 */
export async function getAllPredictions() {
  return apiFetch("/api/predictions");
}

export async function getPredictionsByDetector(detectorName: string) {
  return apiFetch(`/api/predictions/${encodeURIComponent(detectorName)}`);
}

export interface Detection {
  detector: string
  label: string
  src_ip: string
  dst_ip: string
  port: string | number
  timestamp: string
}

export interface DetectionsResponse {
  total: number
  detections: Detection[]
}

export async function getDetections(): Promise<DetectionsResponse> {
  return apiFetch("/api/detections");
}

/**
 * Ground Truth APIs
 */
export async function getGroundTruthSummary() {
  return apiFetch("/api/ground-truth");
}

export async function getGroundTruthByType(attackType: string) {
  return apiFetch(`/api/ground-truth/${encodeURIComponent(attackType)}`);
}

/**
 * Metrics APIs
 */
export async function getMetrics(): Promise<MetricsResponse> {
  return apiFetch("/api/metrics", { cache: "no-store" });
}

export async function getVaptReport(): Promise<VaptReport> {
  return apiFetch("/api/vapt/report");
}

export async function startVaptScan(name: string): Promise<VaptScanLaunch> {
  return apiFetch("/api/vapt/scan", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export async function getVaptScanStatus(): Promise<VaptScanStatus> {
  return apiFetch("/api/vapt/scan/status");
}

export function getMetricsChart(chartName: string) {
  return `${API_BASE_URL}/api/metrics/chart/${encodeURIComponent(chartName)}`;
}

/**
 * RL Training APIs
 */
export async function getRLTraining(): Promise<RLTrainingResponse> {
  return apiFetch("/api/rl-training");
}

export async function postRLTrainingStep(): Promise<RLTrainingResponse> {
  return apiFetch("/api/rl-training/step", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

/**
 * Live Traffic APIs
 */
export async function getTrafficSummary(): Promise<TrafficSummaryResponse> {
  return apiFetch("/api/traffic/summary");
}

export async function getTrafficLive(offset = 0, limit = 100): Promise<TrafficLiveResponse> {
  return apiFetch(`/api/traffic/live?offset=${offset}&limit=${limit}`);
}

/**
 * Logs APIs
 */
export async function listLogs() {
  return apiFetch("/api/logs");
}

export async function getLog(logName: string) {
  return apiFetch(`/api/logs/${encodeURIComponent(logName)}`);
}

/**
 * Feedback/Retraining APIs
 */
export async function getFeedbackStatus() {
  return apiFetch("/api/feedback/status");
}

export async function getMissedAttacks() {
  return apiFetch("/api/feedback/missed-attacks");
}

/**
 * Lab/Emulator APIs
 */
export async function getLabHosts() {
  return apiFetch("/api/lab/hosts");
}

export async function getLabTopology() {
  return apiFetch("/api/lab/topology");
}

export async function getLabStatus() {
  return apiFetch("/api/lab/status");
}

export interface LabControlResponse {
  ok: boolean;
  returncode: number;
  stdout: string;
  stderr: string;
  error?: string;
}

export async function startLab(hosts: number): Promise<LabControlResponse> {
  return apiFetch("/api/lab/start", {
    method: "POST",
    body: JSON.stringify({ hosts }),
  });
}

export async function stopLab(): Promise<LabControlResponse> {
  return apiFetch("/api/lab/stop", { method: "POST", body: JSON.stringify({}) });
}

/**
 * IDS Orchestration APIs
 */
export async function startIDS(hosts: number): Promise<LabControlResponse> {
  return apiFetch("/api/ids/start", {
    method: "POST",
    body: JSON.stringify({ hosts }),
  });
}

export async function stopIDS(): Promise<LabControlResponse> {
  return apiFetch("/api/ids/stop", { method: "POST", body: JSON.stringify({}) });
}

export async function getIDSStatus() {
  return apiFetch("/api/ids/status");
}

/**
 * Dashboard APIs (Master Endpoint)
 */
export async function getDashboard() {
  return apiFetch("/api/dashboard");
}
