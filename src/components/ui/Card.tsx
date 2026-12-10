import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

/** surface/card section container. Do NOT use for tables (tables have no background). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-2xl border border-line bg-card p-5', className)} {...rest} />
}
