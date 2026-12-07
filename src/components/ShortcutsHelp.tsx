import Modal from './Modal'

const KEYS: [string, string][] = [
  ['⌘ K  /  Ctrl K', 'Search everything & run commands'],
  ['1 – 9, 0', 'Jump to menu item 01 – 10'],
  ['P', 'Start the client presentation'],
  ['F', 'Start / stop a 25-min focus timer'],
  ['/', 'Search'],
  ['N', 'New task'],
  ['R', 'New restaurant'],
  ['?', 'This list'],
  ['Esc', 'Close any window'],
]

export default function ShortcutsHelp({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose}>
      <ul className="divide-y divide-zinc-800">
        {KEYS.map(([k, what]) => (
          <li key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm">
            <span className="text-zinc-300">{what}</span>
            <kbd className="border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-200">{k}</kbd>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-zinc-500">Shortcuts work when you're not typing in a box.</p>
    </Modal>
  )
}
