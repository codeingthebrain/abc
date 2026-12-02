import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ControlBar } from "@/components/ControlBar"
import { PageHero } from "@/components/PageHero"
import { TopologyView } from "@/components/TopologyView"
import { PipelineWorkflow } from "@/components/PipelineWorkflow"
import { DeployModal } from "@/components/DeployModal"
import { AgentFeedPanel } from "@/components/panels/AgentFeedPanel"
import { useSystem } from "@/context/SystemContext"
import { Activity, ShieldCheck } from "lucide-react"

export default function Dashboard() {
  const {
    state,
    networkConfig,
    running,
    workflowActive,
    pipelineNodes,
    pipelineError,
    modalOpen,
    setModalOpen,
    handleStop,
    handleClean,
    handleDeploy,
    handleDeployClick,
    cancel,
  } = useSystem()

  return (
    <>
      {/* Page header */}
      <div className="animate-fade-in-up" style={{ animationDelay: "0ms" }}>
        <PageHero
          icon={ShieldCheck}
          eyebrow="Security Operations Center"
          title="IDS"
          description="Real-time intrusion detection, live traffic analysis, and threat response across the emulated lab."
          action={
            <Badge variant="outline" className="text-xs">
              {state === "running" ? "System Active" : "Standby"}
            </Badge>
          }
          className="mb-6"
        />
      </div>

      {/* Control Bar */}
      <div id="control-bar" className="animate-fade-in-up mt-6" style={{ animationDelay: "80ms" }}>
        <ControlBar
          state={state}
          onStop={handleStop}
          onClean={handleClean}
          onDeployClick={handleDeployClick}
          onCancel={cancel}
        />
      </div>

        {/* Topology Section */}
        <div id="topology" className="space-y-4 animate-fade-in-up" style={{ animationDelay: "160ms" }}>
          <Card className="overflow-hidden border-cyan-200/40 p-0 shadow-[0_24px_60px_-28px_rgba(15,164,175,.45)] dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 bg-gradient-to-r from-[#0FA4AF]/10 via-transparent to-violet-500/10 px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#0FA4AF] to-[#0b6f77] text-white shadow-[0_12px_28px_-12px_rgba(15,164,175,.9)]">
                  <Activity className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-foreground">
                    Network Topology
                    <span className="flex items-center gap-1 rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-cyan-700 dark:text-cyan-300">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      Live mesh
                    </span>
                  </h2>
                  <p className="text-[12px] text-muted-foreground">Emulated lab • gateway → hosts → SIEM output</p>
                </div>
              </div>
              {networkConfig && (
                <span className="flex items-center gap-1.5 rounded-full border border-border/70 bg-card px-3 py-1.5 font-mono text-[11px] font-bold text-muted-foreground">
                  {networkConfig.internalHosts} nodes • 10.10.10.0/24
                </span>
              )}
            </div>
            <div className="p-3 sm:p-4">
              {networkConfig ? (
                <TopologyView config={networkConfig} loading={state === "deploying"} />
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted/50 text-muted-foreground mb-4">
                    <Activity className="h-8 w-8" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground mb-2">No network deployed</h3>
                  <p className="text-xs text-muted-foreground mb-6">Deploy a network to see the topology visualization</p>
                  <button
                    onClick={handleDeployClick}
                    disabled={state === "deploying" || state === "starting"}
                    className="px-4 py-2 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50"
                  >
                    Deploy Network
                  </button>
                </div>
              )}
            </div>
          </Card>
          {workflowActive && (
            <PipelineWorkflow
              pipelineNodes={pipelineNodes}
              error={pipelineError}
            />
          )}
          <AgentFeedPanel active={running} />
        </div>
      <DeployModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onDeploy={handleDeploy}
        deploying={state === "deploying"}
      />
    </>
  )
}
