import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
  {
    variants: {
      variant: {
        default:
          "border-zinc-950 bg-zinc-950 text-amber-300 hover:bg-zinc-900 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950 dark:hover:bg-amber-300",
        secondary:
          "border-amber-200 bg-amber-100 text-amber-900 hover:bg-amber-200/70 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline:
          "border-black/15 bg-white text-zinc-700 dark:border-white/15 dark:bg-[#1a1711] dark:text-zinc-200",
        trending:
          "border-amber-400 bg-amber-400 text-zinc-950 shadow-[2px_2px_0_#17130a] dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)]",
        recent:
          "border-zinc-950 bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] dark:border-amber-400 dark:bg-[#14120e] dark:text-amber-300",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  className?: string;
}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
