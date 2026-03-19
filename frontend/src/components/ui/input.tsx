import * as React from "react"

import { cn } from "@/lib/utils"

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
      "flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm...",
      className
      )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }
