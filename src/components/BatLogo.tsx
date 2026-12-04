/** Original bat emblem (our own drawing). */
export default function BatLogo({ className = 'h-6 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 50" className={className} aria-hidden="true">
      <path d="M50 20C47 20 46 18 45 13L43 19C36 18 28 14 22 8C18 4 10 4 2 10C8 12 10 18 8 24C14 22 18 24 20 30C24 27 30 28 33 34C37 31 43 33 46 40L50 46L54 40C57 33 63 31 67 34C70 28 76 27 80 30C82 24 86 22 92 24C90 18 92 12 98 10C90 4 82 4 78 8C72 14 64 18 57 19L55 13C54 18 53 20 50 20Z" fill="currentColor" />
    </svg>
  )
}

/** Small round badge with the bat, used as the app logo. */
export function BatBadge({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const box = { sm: 'h-7 w-7 rounded-lg', md: 'h-8 w-8 rounded-xl', lg: 'h-20 w-20 rounded-3xl' }[size]
  const bat = { sm: 'w-5', md: 'w-6', lg: 'w-14' }[size]
  return (
    <div className={`${box} flex shrink-0 items-center justify-center bg-zinc-900 ring-1 ring-amber-300/30 shadow-[0_0_24px_-6px_rgba(252,211,77,0.45)]`}>
      <BatLogo className={`${bat} h-auto text-amber-300`} />
    </div>
  )
}
