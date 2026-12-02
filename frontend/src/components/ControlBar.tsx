import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { StatusIndicator } from "@/components/StatusIndicator"
import { Square, Trash2, Rocket, XCircle, Loader2 } from "lucide-react"
import { type SystemState } from "@/hooks/useSystemStatus"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface ControlBarProps {
  state: SystemState
  onStop: () => void
  onClean: () => void
  onDeployClick: () => void
  onCancel: () => void
}

const statusMap: Record<SystemState, { status: "active" | "inactive" | "warning" | "error"; label: string }> = {
  idle: { status: "inactive", label: "System Idle" },
  starting: { status: "warning", label: "Starting..." },
  running: { status: "active", label: "System Active" },
  stopping: { status: "warning", label: "Stopping..." },
  deploying: { status: "warning", label: "Deploying..." },
  error: { status: "error", label: "System Error" },
}

export function ControlBar({ state, onStop, onClean, onDeployClick, onCancel }: ControlBarProps) {
  const busy = state === "starting" || state === "stopping" || state === "deploying"

  return (
    <Card className="border-border/70 p-4 shadow-sm md:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary sm:flex">
            <Rocket className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">Environment controls</p>
            <p className="hidden text-xs text-muted-foreground sm:block">Manage the emulated security lab</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Deploy button - now the primary action */}
          <Button
            size="sm"
            variant="default"
            className={cn(
              "gap-1.5 transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0",
              state === "idle" && "ring-2 ring-primary/25"
            )}
            disabled={busy}
            onClick={onDeployClick}
          >
            {state === "deploying" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Rocket className="h-3.5 w-3.5" />}
            Deploy
          </Button>

          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  size="sm"
                  variant="secondary"
                  className="gap-1.5 transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
                  disabled={state === "idle" || state === "stopping"}
                />
              }
            >
              {state === "stopping" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Square className="h-3.5 w-3.5" />}
              Stop
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Stop the system?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will halt live capture, attacks, and detectors. The lab will be destroyed and all processes will stop.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel
                  onClick={() => {
                    onStop()
                    toast("System stopping", { description: "Shutting down active processes..." })
                  }}
                >
                  Cancel & Stop
                </AlertDialogCancel>
                <AlertDialogAction
                  className="bg-transparent text-slate-600 border border-slate-300 hover:bg-slate-100"
                  onClick={() => {
                    // Keep running - just close dialog
                  }}
                >
                  Keep Running
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <div className="mx-1 h-5 w-px bg-border" />

          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button
                  size="sm"
                  variant="outline"
                  className="gap-1.5 transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
                  disabled={busy}
                />
              }
            >
              <Trash2 className="h-3.5 w-3.5" /> Clean
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clean all data?</AlertDialogTitle>
                <AlertDialogDescription>
                  This clears packet logs, alerts, and evaluation results. This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    onClean()
                    toast.success("Data cleaned", { description: "All logs and results cleared." })
                  }}
                >
                  Clean
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <Button
            size="sm"
            variant="ghost"
            className="gap-1.5 text-destructive hover:text-destructive transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
            disabled={!busy}
            onClick={() => {
              onCancel()
              toast.error("Operation cancelled")
            }}
          >
            <XCircle className="h-3.5 w-3.5" /> Cancel
          </Button>
        </div>

        <StatusIndicator status={statusMap[state].status} label={statusMap[state].label} />
      </div>
    </Card>
  )
}
