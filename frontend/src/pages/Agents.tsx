import { AgentFeedPanel } from "@/components/panels/AgentFeedPanel"
import { PageHero } from "@/components/PageHero"
import { useSystem } from "@/context/SystemContext"
import { MessagesSquare } from "lucide-react"

export default function Agents() {
  const { running } = useSystem()

  return (
    <div className="page-wrap stagger">
      <PageHero
        icon={MessagesSquare}
        tone="blue"
        eyebrow="Multi-agent system"
        title="Agent Communication"
        description="LangGraph agents talk, attack, defend and coordinate — reference architecture on top, live message stream below."
      />
      <div className="animate-fade-in-up" style={{ animationDelay: "80ms" }}>
        <AgentFeedPanel active={running} />
      </div>
    </div>
  )
}
