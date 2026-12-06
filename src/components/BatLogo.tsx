/** Original bat emblem (our own drawing). */
export default function BatLogo({ className = 'h-6 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 50" className={className} aria-hidden="true">
      <path d="M50 20C47 20 46 18 45 13L43 19C36 18 28 14 22 8C18 4 10 4 2 10C8 12 10 18 8 24C14 22 18 24 20 30C24 27 30 28 33 34C37 31 43 33 46 40L50 46L54 40C57 33 63 31 67 34C70 28 76 27 80 30C82 24 86 22 92 24C90 18 92 12 98 10C90 4 82 4 78 8C72 14 64 18 57 19L55 13C54 18 53 20 50 20Z" fill="currentColor" />
    </svg>
  )
}

/** Square logo badge: black bat on amber (or just the bat with `plain`). */
export function BatBadge({ size = 'md', plain = false }: { size?: 'sm' | 'md' | 'lg'; plain?: boolean }) {
  const box = { sm: 'h-5 w-5', md: 'h-7 w-7', lg: 'h-14 w-14' }[size]
  const bat = { sm: 'w-4', md: 'w-5', lg: 'w-10' }[size]
  if (plain) return <BatLogo className={`${bat} h-auto text-black`} />
  return (
    <div className={`${box} flex shrink-0 items-center justify-center bg-indigo-500`}>
      <BatLogo className={`${bat} h-auto text-black`} />
    </div>
  )
}
