import { useTheme } from "next-themes"
import { Sun, Moon, Monitor } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"

export function ThemeToggle() {
  const { theme, setTheme, mounted } = useTheme()
  const [isClient, setIsClient] = useState(false)

  useEffect(() => {
    setIsClient(true)
  }, [])

  if (!mounted || !isClient) return null

  const isDark = theme === "dark"

  return (
    <div className="flex items-center gap-2">
      <Button
        size="icon-sm"
        variant="outline"
        className="glass transition-all hover:scale-105"
        onClick={() => setTheme(isDark ? "light" : "dark")}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-amber-500" />
        ) : (
          <Moon className="h-4 w-4 text-slate-500" />
        )}
      </Button>
      <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
        {isDark ? "Dark" : "Light"}
      </span>
    </div>
  )
}