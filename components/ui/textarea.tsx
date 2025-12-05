import * as React from "react"

import { cn } from "@/lib/utils"

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        // Higher-contrast default styles for all multi-line inputs
        "flex min-h-[60px] w-full rounded-md border-2 border-purple-300 bg-slate-900/85 px-3 py-2 text-base text-white shadow-[0_0_0_1px_rgba(255,255,255,0.35)] placeholder:text-white placeholder:font-semibold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-purple-300 focus-visible:border-white hover:border-white hover:shadow-[0_0_0_1px_rgba(255,255,255,0.6)] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className,
      )}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = "Textarea"

export { Textarea }
