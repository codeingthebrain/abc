import { useEffect, useRef, useState } from "react"
import { getMetrics, type DetectorMetrics as ApiDetectorMetrics, type MetricsResponse } from "@/services/api"
import { type EvaluationResult } from "@/types/evaluation"

export function useEvaluation(active: boolean) {
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [refreshVersion, setRefreshVersion] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (!active) return

    let mounted = true
    const fetchEvaluation = async () => {
      try {
        const response = await getMetrics() as MetricsResponse
        if (!response.overall) throw new Error("The evaluation report is missing overall metrics.")
        if (!mounted) return

        const overall = response.overall
        const tp = Number(overall.total_tp) || 0
        const fp = Number(overall.total_fp) || 0
        const fn = Number(overall.total_fn) || 0
        const tn = overall.total_tn === undefined ? undefined : Number(overall.total_tn) || 0
        const precision = Number(overall.avg_precision) || 0
        const recall = Number(overall.avg_recall) || 0
        const f1 = Number(overall.avg_f1) || 0
        const accuracy = overall.avg_accuracy === undefined || overall.avg_accuracy === null
          ? (tn === undefined || tp + fp + fn + tn === 0 ? undefined : (tp + tn) / (tp + fp + fn + tn))
          : Number(overall.avg_accuracy)

        setEvaluation({
          timestamp: response.timestamp || new Date().toISOString(),
          dataUpdatedAt: response.data_updated_at ?? undefined,
          precision,
          recall,
          f1,
          accuracy,
          metrics: {
            accuracy: accuracy === undefined ? undefined : accuracy * 100,
            precision: precision * 100,
            recall: recall * 100,
            f1Score: f1 * 100,
          },
          matrix: { truePositive: tp, falseNegative: fn, falsePositive: fp, trueNegative: tn },
          detectors: (response.per_detector ?? []).map((detector: ApiDetectorMetrics) => ({
            name: String(detector.name || "Unknown"),
            precision: Number(detector.precision) || 0,
            recall: Number(detector.recall) || 0,
            f1: Number(detector.f1) || 0,
            accuracy: detector.accuracy,
            truePositive: detector.tp,
            falsePositive: detector.fp,
            falseNegative: detector.fn,
            trueNegative: detector.tn,
            groundTruthCount: detector.gt_count,
            predictionCount: detector.pred_count,
            evaluatedTargets: detector.evaluated_targets,
          })),
          totalGroundTruth: overall.total_gt ?? tp + fn,
          totalPredictions: overall.total_pred ?? tp + fp,
          source: response.source,
          scope: response.scope,
          evaluationUnit: response.evaluation_unit,
        })
        setError(null)
      } catch (cause: unknown) {
        if (!mounted) return
        setError(cause instanceof Error ? cause.message : "Failed to fetch evaluation results.")
      } finally {
        if (mounted) setRefreshing(false)
      }
    }

    void fetchEvaluation()
    intervalRef.current = setInterval(() => void fetchEvaluation(), 8000)
    return () => {
      mounted = false
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [active, refreshVersion])

  const loading = active && evaluation === null && error === null
  const refresh = () => {
    setRefreshing(true)
    setRefreshVersion((version) => version + 1)
  }
  return { evaluation, error, loading, refreshing, refresh }
}
