import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // High-contrast, always-visible boundaries for all forms
          "flex h-10 w-full rounded-lg border-2 border-purple-300 bg-slate-900/85 px-4 py-2 text-base text-white shadow-[0_0_0_1px_rgba(255,255,255,0.35)] transition-all duration-300 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-white placeholder:font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300 focus-visible:ring-offset-2 focus-visible:border-white hover:border-white hover:shadow-[0_0_0_1px_rgba(255,255,255,0.6)] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
