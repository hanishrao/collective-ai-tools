import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "../../lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-semibold ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] hover:bg-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-black/15 bg-white text-zinc-800 hover:border-amber-500 hover:bg-amber-50 hover:text-zinc-950 dark:border-white/15 dark:bg-[#14120e] dark:text-zinc-100 dark:hover:border-amber-400 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50",
        secondary:
          "border border-amber-200 bg-amber-100 text-amber-900 hover:bg-amber-200/70 dark:border-amber-400/30 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25",
        ghost:
          "text-zinc-700 hover:bg-amber-50 hover:text-zinc-950 dark:text-zinc-200 dark:hover:bg-amber-400/10 dark:hover:text-zinc-50",
        link: "font-semibold text-amber-700 underline-offset-4 hover:text-amber-800 hover:underline dark:text-amber-300 dark:hover:text-amber-200",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const classes = cn(buttonVariants({ variant, size, className }))

    // asChild: apply button styles to the single child element (e.g. a link)
    // instead of wrapping it in a <button>, which would nest interactive tags.
    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>
      return React.cloneElement(child, {
        className: cn(classes, child.props.className),
      })
    }

    return (
      <button className={classes} ref={ref} {...props}>
        {children}
      </button>
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
