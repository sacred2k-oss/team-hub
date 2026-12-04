/** Ash-Sharh 94:6, shown as the app's motto. */
export default function Verse({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <p className="flex flex-wrap items-baseline gap-x-2 text-sm text-zinc-400">
        <span lang="ar" dir="rtl" className="font-arabic text-lg text-amber-200/90">إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا</span>
        <span className="italic">Indeed, with hardship comes ease.</span>
      </p>
    )
  }
  return (
    <figure className="text-center">
      <p lang="ar" dir="rtl" className="font-arabic text-3xl leading-relaxed text-amber-200">
        إِنَّ مَعَ ٱلْعُسْرِ يُسْرًا
      </p>
      <p className="mt-1 text-sm italic text-zinc-300">Inna ma'al ʿusri yusra</p>
      <p className="text-sm text-zinc-400">Indeed, with hardship comes ease.</p>
      <figcaption className="mt-1 text-xs text-zinc-500">Al-Qur'an · Ash-Sharh 94:6</figcaption>
    </figure>
  )
}
