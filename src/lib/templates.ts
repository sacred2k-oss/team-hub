import { formatEUR } from './money'
import type { Restaurant, TeamMember } from './types'

export const PLACEHOLDERS: [string, string][] = [
  ['{{restaurant}}', 'Restaurant name'],
  ['{{contact}}', 'Contact person'],
  ['{{city}}', 'City'],
  ['{{price}}', 'Monthly price'],
  ['{{me}}', 'Your name'],
]

/** Fills {{placeholders}} with a restaurant's details. */
export function fillTemplate(body: string, r: Partial<Restaurant> | null, me: TeamMember | null) {
  const values: Record<string, string> = {
    restaurant: r?.name || '[Restaurant]',
    contact: r?.contact_person || (body.match(/Hallo|Guten/) ? 'zusammen' : 'there'),
    city: r?.city || '[City]',
    price: formatEUR(Number(r?.monthly_price ?? 79)),
    me: me?.display_name.split(' ')[0] || '[Name]',
  }
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (all, key: string) => values[key.toLowerCase()] ?? all)
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    return ok
  }
}

export const whatsappLink = (phone: string, text: string) => {
  let digits = phone.replace(/[^\d+]/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  else if (digits.startsWith('+')) digits = digits.slice(1)
  else if (digits.startsWith('0')) digits = `49${digits.slice(1)}` // German numbers without country code
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}
