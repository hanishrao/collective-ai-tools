/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import * as React from "react"
import { cn } from "../../lib/utils"

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full rounded-md border border-black/15 bg-white px-3 py-2 text-sm text-zinc-950 placeholder:text-zinc-400 hover:border-amber-500/60 focus-visible:border-amber-500 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500/50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#1a1711] dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:hover:border-amber-400/60 dark:focus-visible:border-amber-400",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
