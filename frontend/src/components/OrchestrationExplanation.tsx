import { Network, Cpu, ShieldAlert, CheckCircle2, MessageSquare, Flag, Info } from "lucide-react"

export function OrchestrationExplanation() {
  const steps = [
    {
      id: "ask_hosts",
      title: "Host Planning",
      icon: Network,
      color: "text-purple-600 bg-purple-50 border-purple-200",
      desc: "LangGraph determines the target host scale."
    },
    {
      id: "deploy_lab",
      title: "Lab Deployer",
      icon: Cpu,
      color: "text-blue-600 bg-blue-50 border-blue-200",
      desc: "Executes blueprint & spins up Containerlab."
    },
    {
      id: "start_capture",
      title: "Traffic Capture",
      icon: ShieldAlert,
      color: "text-emerald-600 bg-emerald-50 border-emerald-200",
      desc: "Deploys live traffic monitor to capture PCAP/CSV."
    },
    {
      id: "parallel_attack_ml",
      title: "Attack & ML",
      icon: Cpu,
      color: "text-amber-600 bg-amber-50 border-amber-200",
      desc: "Parallel execution of red-team & 6 ML models."
    },
    {
      id: "ground_truth",
      title: "Validator",
      icon: CheckCircle2,
      color: "text-indigo-600 bg-indigo-50 border-indigo-200",
      desc: "Compares AI predictions vs actual attack logs."
    },
    {
      id: "feedback_node",
      title: "Feedback Loop",
      icon: MessageSquare,
      color: "text-pink-600 bg-pink-50 border-pink-200",
      desc: "Identifies misses & triggers model retraining."
    },
    {
      id: "finalize",
      title: "Coordinator",
      icon: Flag,
      color: "text-teal-600 bg-teal-50 border-teal-200",
      desc: "Finalizes the LangGraph orchestration state."
    }
  ]

  return (
    <div className="mb-6 rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="bg-slate-50 border-b border-slate-100 px-5 py-4 flex items-start gap-3">
        <div className="mt-0.5 rounded-full bg-blue-100 p-1.5 text-blue-600 flex-shrink-0">
          <Info className="h-4 w-4" />
        </div>
        <div>
          <h3 className="font-semibold text-slate-800">Agentic Orchestration Architecture (LangGraph)</h3>
          <p className="text-sm text-slate-500 mt-1">
            The multi-agent system uses <code className="text-xs bg-slate-200 px-1 py-0.5 rounded">ids_graph.py</code> to coordinate execution.
            Below is the fixed agent execution path. The live communication logs from these agents will appear below when the orchestration is active.
          </p>
        </div>
      </div>
      
      <div className="p-5 overflow-x-auto scrollbar-thin">
        <div className="flex items-stretch min-w-max gap-3 pb-2">
          {steps.map((step, idx) => (
            <div key={step.id} className="flex items-center">
              <div className={`flex w-44 flex-col items-start gap-2 rounded-lg border p-4 transition-all hover:shadow-md ${step.color}`}>
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/60 text-xs font-bold shadow-sm">
                    {idx + 1}
                  </span>
                  <step.icon className="h-4 w-4 opacity-75" />
                </div>
                <h4 className="font-bold text-sm tracking-tight">{step.title}</h4>
                <p className="text-xs opacity-80 leading-snug">{step.desc}</p>
              </div>
              
              {idx < steps.length - 1 && (
                <div className="flex w-6 justify-center text-slate-300">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M5 12h14"></path>
                    <path d="m12 5 7 7-7 7"></path>
                  </svg>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
