import { type ReactNode, useState } from "react"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Menu } from "lucide-react"

interface DashboardLayoutProps {
  sidebar: ReactNode
  header: ReactNode
  children: ReactNode
}

export function DashboardLayout({ sidebar, header, children }: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="dashboard-shell flex h-screen w-full overflow-hidden bg-background text-foreground">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col md:flex">
        {sidebar}
      </aside>

      {/* Main area */}
      <div className="relative flex flex-1 flex-col overflow-hidden">
        {/* ambient blue wash */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(600px 200px at 10% 0%, rgba(37,99,235,.06), transparent 60%), radial-gradient(600px 220px at 85% 0%, rgba(59,130,246,.06), transparent 60%), radial-gradient(700px 260px at 50% 100%, rgba(147,197,253,.05), transparent 60%)",
          }}
        />
        {/* Header */}
        <header className="dashboard-header relative z-10 flex h-[76px] shrink-0 items-center gap-3 border-b border-border/70 bg-white/80 px-4 shadow-[0_8px_30px_-18px_rgba(37,99,235,.25)] backdrop-blur-xl md:px-8 dark:bg-slate-900/60">
          <div className="flex flex-1 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger render={<Button size="icon" variant="outline" className="shrink-0 md:hidden" />}>
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="left" className="w-64 p-0">
                {sidebar}
              </SheetContent>
            </Sheet>
            <div className="flex-1 min-w-0">{header}</div>
          </div>
        </header>

        {/* Scrollable content */}
        <main className="console-canvas relative flex-1 overflow-y-auto p-4 [overflow-anchor:none] md:p-8">
          <div className="relative z-10 mx-auto w-full max-w-[1600px]">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
