import { useState, useCallback, useRef } from "react"
import { startLab, stopLab, startIDS, stopIDS } from "@/services/api"

export type SystemState = "idle" | "starting" | "running" | "stopping" | "deploying" | "error"

export function useSystemStatus() {
  const [state, setState] = useState<SystemState>("idle")
  const [deployOutput, setDeployOutput] = useState<string>("")
  const [error, setError] = useState<string | null>(null)
  const busyRef = useRef(false)
  const stopRequestedRef = useRef(false)

  const start = useCallback(() => {
    if (busyRef.current) return
    busyRef.current = true
    stopRequestedRef.current = false
    setState("starting")
    setError(null)
    startIDS(5)
      .then((res) => {
        if (stopRequestedRef.current) { setState("idle"); return }
        if (res.ok) {
          setState("running")
        } else {
          setError(res.stderr || res.error || "Failed to start IDS")
          setState("error")
        }
      })
      .catch((e) => {
        if (stopRequestedRef.current) { setState("idle"); return }
        setError(e?.message || "Failed to start IDS")
        setState("error")
      })
      .finally(() => {
        busyRef.current = false
      })
  }, [])

  const stop = useCallback(() => {
    // Stop can always run (cleanup operation) — don't block on busyRef
    stopRequestedRef.current = true
    setState("stopping")
    setError(null)
    // Stop IDS first, then stop the lab
    stopIDS()
      .then(() => stopLab())
      .then(() => setState("idle"))
      .catch((e) => {
        setError(e?.message || "Failed to stop")
        setState("error")
      })
  }, [])

  const clean = useCallback(() => {
    setState("idle")
    setDeployOutput("")
    setError(null)
  }, [])

  const deployStart = useCallback(() => {
    setState("deploying")
    setDeployOutput("")
    setError(null)
  }, [])

  const deployFinish = useCallback((output?: string) => {
    if (output) setDeployOutput(output)
    setState("running")
  }, [])

  const deployFail = useCallback((errMsg: string) => {
    setError(errMsg)
    setState("error")
  }, [])

  const cancel = useCallback(() => {
    stopRequestedRef.current = true
    setState("idle")
    setDeployOutput("")
    setError(null)
  }, [])

  const deployLab = useCallback(async (hosts: number) => {
    if (busyRef.current) return { ok: false, error: "Another operation is in progress" }
    busyRef.current = true
    stopRequestedRef.current = false
    setState("deploying")
    setDeployOutput("")
    setError(null)
    try {
      const res = await startLab(hosts)
      if (stopRequestedRef.current) { setState("idle"); return { ok: false, error: "Cancelled" } }
      if (res.ok) {
        setDeployOutput(res.stdout || "")
        setState("running")
        return res
      } else {
        setError(res.stderr || res.error || "Lab start failed")
        setState("error")
        return res
      }
    } catch (e: unknown) {
      if (stopRequestedRef.current) { setState("idle"); return { ok: false, error: "Cancelled" } }
      const msg = (e as { message?: string })?.message || "Lab start failed"
      setError(msg)
      setState("error")
      return { ok: false, error: msg }
    } finally {
      busyRef.current = false
    }
  }, [])

  return {
    state, deployOutput, error, start, stop, clean,
    deployStart, deployFinish, deployFail, cancel, deployLab, stopLab,
  }
}