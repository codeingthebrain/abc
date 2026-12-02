import { PageHero } from "@/components/PageHero"
import { PipelineCheckpointLog } from "@/components/PipelineCheckpointLog"
import { useSystem } from "@/context/SystemContext"
import { ListChecks } from "lucide-react"

export default function Checkpoints() {
  const { checkpoints } = useSystem()

  return (
    <div className="page-wrap stagger">
      <PageHero
        icon={ListChecks}
        eyebrow="Pipeline status"
        title="Checkpoint Event Log"
        description="Live orchestration events from each stage of the IDS detection workflow."
      />
      <div className="mt-6">
        <PipelineCheckpointLog checkpoints={checkpoints} />
      </div>
    </div>
  )
}
