import React from "react"
import { MoonIcon, SunIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/components/theme-provider"

export function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === "dark"

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={toggleTheme}
      title={isDark ? "Switch to White Theme" : "Switch to Black Theme"}
      aria-label={isDark ? "Switch to White Theme" : "Switch to Black Theme"}
      className={`size-8 rounded-lg border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground transition-colors shrink-0 ${className}`}
    >
      {isDark ? (
        <SunIcon className="size-4 text-[#19d6c6]" />
      ) : (
        <MoonIcon className="size-4 text-[#071c46]" />
      )}
    </Button>
  )
}
