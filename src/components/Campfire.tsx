/** A small animated campfire. */
export default function Campfire({ className = 'h-14 w-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 60" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="cf-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ee7a24" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ee7a24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className="fire-glow-soft" cx="32" cy="50" rx="30" ry="9" fill="url(#cf-glow)" />
      {/* Flames */}
      <path className="flame" d="M32 6C38 16 46 22 44 34C43 42 38 46 32 46C26 46 21 42 20 34C18 24 27 18 32 6Z" fill="#e8661c" />
      <path className="flame flame-2" d="M32 16C36 24 40 28 39 36C38 41 35 44 32 44C29 44 26 41 25 36C24 29 29 24 32 16Z" fill="#f9a03f" />
      <path className="flame flame-3" d="M32 26C34 31 36 34 35 38C34.5 41 33.5 42.5 32 42.5C30.5 42.5 29.5 41 29 38C28.5 34 30.5 31 32 26Z" fill="#fde7a6" />
      {/* Embers */}
      <circle className="ember" cx="27" cy="20" r="0.9" fill="#fdb26b" />
      <circle className="ember" style={{ animationDelay: '-1.2s' }} cx="37" cy="16" r="0.8" fill="#fde7a6" />
      <circle className="ember" style={{ animationDelay: '-2.1s' }} cx="32" cy="12" r="0.7" fill="#f9953f" />
      {/* Logs */}
      <rect x="13" y="44" width="38" height="7" rx="3.5" fill="#5a3823" transform="rotate(-13 32 47.5)" />
      <rect x="13" y="44" width="38" height="7" rx="3.5" fill="#6f4529" transform="rotate(13 32 47.5)" />
    </svg>
  )
}
