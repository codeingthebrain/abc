import { useEffect } from "react"

export function AmbientMesh() {
  useEffect(() => {
    // Create dynamic gradient orbs for a living background
    const orbs = document.createElement("div")
    orbs.className = "fixed inset-0 z-[-1] overflow-hidden pointer-events-none"
    orbs.innerHTML = `
      <div class="orb orb-a"></div>
      <div class="orb orb-b"></div>
      <div class="orb orb-c"></div>
      <div class="ambient-mesh"></div>
    `
    document.body.appendChild(orbs)
    return () => document.body.removeChild(orbs)
  }, [])

  return null
}