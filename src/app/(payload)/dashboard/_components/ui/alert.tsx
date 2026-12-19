import * as React from 'react'
import { cn } from '../../_lib/utils'

function Alert({ className, variant = 'default', ...props }: React.HTMLAttributes<HTMLDivElement> & { variant?: 'default' | 'warning' | 'destructive' }) {
  return (
    <div
      role="alert"
      className={cn(
        'relative w-full rounded-xl border p-4 text-sm',
        variant === 'warning' && 'border-amber-200 bg-amber-50 text-amber-900',
        variant === 'destructive' && 'border-red-200 bg-red-50 text-red-900',
        variant === 'default' && 'border-zinc-200 bg-zinc-50 text-zinc-800',
        className,
      )}
      {...props}
    />
  )
}

export { Alert }
