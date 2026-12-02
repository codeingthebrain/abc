import { DashboardLayout } from "@/layouts/DashboardLayout"
import { Sidebar } from "@/layouts/Sidebar"
import { Header } from "@/layouts/Header"
import { SystemProvider } from "@/context/SystemContext"
import { Routes, Route, Navigate } from "react-router-dom"
import DashboardOverview from "@/pages/DashboardOverview"
import Dashboard from "@/pages/Dashboard"
import Packets from "@/pages/Packets"
import Attacks from "@/pages/Attacks"
import Checkpoints from "@/pages/Checkpoints"
import Evaluation from "@/pages/Evaluation"
import Vapt from "@/pages/Vapt"
import NetworkMap from "@/pages/NetworkMap"

function App() {
  return (
    <SystemProvider>
      <DashboardLayout sidebar={<Sidebar />} header={<Header />}>
        <Routes>
          <Route path="/" element={<DashboardOverview />} />
          <Route path="/ids" element={<Dashboard />} />
          <Route path="/vapt" element={<Vapt />} />
          <Route path="/network-map" element={<NetworkMap />} />
          <Route path="/packets" element={<Packets />} />
          <Route path="/attacks" element={<Attacks />} />
          <Route path="/checkpoints" element={<Checkpoints />} />
          <Route path="/evaluation" element={<Evaluation />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </DashboardLayout>
    </SystemProvider>
  )
}

export default App
