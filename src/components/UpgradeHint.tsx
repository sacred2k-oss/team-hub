/** Shown when supabase/upgrade-1-features.sql hasn't been run yet. */
export default function UpgradeHint({ what }: { what: string }) {
  return (
    <div className="card border-amber-500/30 bg-amber-500/5 text-sm">
      <p className="font-medium text-amber-200">🔧 {what} needs a quick database upgrade</p>
      <p className="mt-1 text-zinc-400">
        In Supabase open <b>SQL Editor → New query</b>, paste the file <code className="rounded bg-zinc-800 px-1">supabase/upgrade-1-features.sql</code> from
        the GitHub repo, and click <b>Run</b>. Then reload this page.
      </p>
    </div>
  )
}
