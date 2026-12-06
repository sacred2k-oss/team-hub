import { useEffect, type ReactNode } from 'react'
import { XIcon } from './icons'

/** Full-screen sheet on phones, centered dialog on bigger screens. */
export default function Modal({
  title,
  onClose,
  children,
  footer,
}: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[92vh] w-full flex-col border border-zinc-700 bg-zinc-950 sm:max-w-lg"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-indigo-500 py-1 pl-4 pr-1 text-black">
          <h2 className="truncate font-mono text-[12px] font-bold uppercase tracking-[0.14em]">{title}</h2>
          <button className="p-1.5 text-black/70 hover:text-black" onClick={onClose} aria-label="Close">
            <XIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4">{children}</div>
        {footer && (
          <div
            className="flex items-center gap-2 border-t border-zinc-800 px-4 py-3"
            style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
