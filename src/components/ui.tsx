import type { ReactNode } from 'react'

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-5 w-5 animate-spin rounded-full border-2 border-zinc-800 border-t-indigo-500 ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}

export function FullScreenMessage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-md">
        <h1 className="mb-2 font-mono text-sm font-semibold uppercase tracking-[0.12em] text-indigo-400">{title}</h1>
        <div className="text-sm leading-relaxed text-zinc-400">{children}</div>
      </div>
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-zinc-800 pb-3">
      <div className="min-w-0">
        <h1 className="font-mono text-[15px] font-semibold uppercase tracking-[0.12em] text-indigo-400">{title}</h1>
        {subtitle && <p className="mt-0.5 text-[13px] text-zinc-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}
