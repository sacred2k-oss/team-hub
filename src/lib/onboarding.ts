import { addDays, todayISO } from './dates'
import { styleById } from './siteStyles'
import type { Priority, Restaurant } from './types'

/**
 * Client onboarding: the questions you ask a new client, and the to-do list
 * that is generated from their answers. Every client gets a different list.
 */

export type ServiceId = 'website' | 'google' | 'reservations' | 'nfc' | 'social' | 'menu' | 'ordering'

export const SERVICES: { id: ServiceId; label: string; emoji: string; hint: string }[] = [
  { id: 'website', label: 'Website', emoji: '🌐', hint: 'New or redesigned website' },
  { id: 'google', label: 'Google profile', emoji: '📍', hint: 'Google Business profile: hours, photos, menu' },
  { id: 'reservations', label: 'Online reservations', emoji: '📅', hint: 'Book a table online' },
  { id: 'nfc', label: 'NFC review cards', emoji: '⭐', hint: 'Tap-to-review cards for the tables' },
  { id: 'social', label: 'Social media', emoji: '📸', hint: 'Instagram / Facebook / TikTok' },
  { id: 'menu', label: 'Digital menu', emoji: '📖', hint: 'Menu page / QR code menu' },
  { id: 'ordering', label: 'Online ordering', emoji: '🛵', hint: 'Delivery / pickup orders' },
]

export type Intake = {
  services: ServiceId[]
  website: {
    domain: 'have' | 'new' | 'unsure'
    domainName: string
    oldSite: string
    style: string
    logo: 'have' | 'need' | 'none'
    photos: 'have' | 'shoot' | 'stock'
    menuSource: 'pdf' | 'paper' | 'website' | 'none'
    languages: 'de' | 'de-en'
  }
  google: { status: 'access' | 'no-access' | 'none' }
  reservations: { tool: 'form' | 'thefork' | 'opentable' | 'quandoo' | 'phone' }
  nfc: { tables: number; logo: boolean }
  social: { platforms: string[]; postsPerWeek: number }
  menu: { qr: boolean; languages: 'de' | 'de-en' }
  ordering: { platform: string }
  golive: string
  lead: string
  contactBy: 'phone' | 'whatsapp' | 'email' | 'visit'
  bestTime: string
  notes: string
  doneAt?: string
}

export function defaultIntake(lead: string): Intake {
  return {
    services: ['website', 'google', 'nfc'],
    website: { domain: 'have', domainName: '', oldSite: '', style: 'trattoria', logo: 'have', photos: 'have', menuSource: 'pdf', languages: 'de-en' },
    google: { status: 'access' },
    reservations: { tool: 'form' },
    nfc: { tables: 10, logo: true },
    social: { platforms: ['Instagram'], postsPerWeek: 2 },
    menu: { qr: true, languages: 'de-en' },
    ordering: { platform: '' },
    golive: addDays(todayISO(), 21),
    lead,
    contactBy: 'whatsapp',
    bestTime: '',
    notes: '',
  }
}

export type DraftTask = {
  key: string
  title: string
  description: string
  priority: Priority
  due: string
  assignee: string
  include: boolean
  group: string
}

/** Builds the to-do list for this client from the answers. */
export function generateTasks(i: Intake, r: Pick<Restaurant, 'name' | 'contact_person' | 'monthly_price'>, partner: string | null): DraftTask[] {
  const today = todayISO()
  const span = Math.max(7, Math.round((Date.parse(i.golive) - Date.parse(today)) / 86_400_000))
  const at = (f: number) => addDays(today, Math.round(span * f))
  const who = r.contact_person || 'the owner'
  const list: DraftTask[] = []
  const add = (group: string, f: number, title: string, description = '', priority: Priority = 'medium', assignee = i.lead) =>
    list.push({ key: `${group}-${list.length}`, group, title, description, priority, due: at(f), assignee, include: true })
  const has = (s: ServiceId) => i.services.includes(s)

  // ---- Start ----
  add('Start', 0, `Kickoff with ${who}: confirm what they want`, `Go through the answers together (${i.services.map((s) => SERVICES.find((x) => x.id === s)?.label).join(', ')}). Agree on go-live ${i.golive}. Best way to reach them: ${{ whatsapp: 'WhatsApp', phone: 'phone', email: 'email', visit: 'drop by' }[i.contactBy]}${i.bestTime ? `, ${i.bestTime}` : ''}.`, 'high')
  add('Start', 0.05, 'Collect basics: hours, address, phone, legal details', 'Opening hours, exact address, owner name + VAT ID (for the Impressum), email for reservations.', 'high')
  add('Start', 0.08, `Set up monthly payment (${Number(r.monthly_price)} €)`, 'Send the contract / first invoice and set up the monthly payment.', 'medium', partner ?? i.lead)

  // ---- Website ----
  if (has('website')) {
    const w = i.website
    const style = styleById(w.style)
    if (w.domain === 'new') add('Website', 0.08, `Register domain ${w.domainName || '(pick a name with the client)'}`, 'Check it is free, register it in the client’s name if possible.', 'high')
    else if (w.domain === 'have') add('Website', 0.1, `Get domain / DNS access${w.domainName ? ` for ${w.domainName}` : ''}`, 'Ask who hosts the domain and get a login or ask them to add our DNS records.', 'high')
    else add('Website', 0.08, 'Find out who owns the domain', 'The client is not sure. Check WHOIS and ask their previous web person.', 'high')
    if (w.oldSite.trim()) add('Website', 0.12, `Review old website ${w.oldSite.trim()}`, 'Copy texts worth keeping, note what they liked and disliked, plan redirects so Google rankings stay.')
    if (w.logo === 'have') add('Website', 0.1, 'Get logo files (SVG or large PNG)')
    else if (w.logo === 'need') add('Website', 0.2, 'Design a simple logo', 'Two or three options, matching the website style.', 'medium')
    else add('Website', 0.2, 'Make a clean text logo (wordmark)')
    if (w.photos === 'shoot') add('Website', 0.25, 'Book and do the photo shoot', 'Signature dishes, interior, terrace, team. Golden hour or daylight. Ask them to prep 5–6 dishes.', 'high')
    else if (w.photos === 'have') add('Website', 0.15, 'Collect their photos', 'Ask for originals (not WhatsApp-compressed). Food, interior, team, outside.')
    else add('Website', 0.3, 'Pick stock photos that match the cuisine')
    if (w.menuSource === 'paper') add('Website', 0.15, 'Photograph and type up the paper menu', 'Include prices and allergens.')
    else if (w.menuSource === 'pdf') add('Website', 0.12, 'Get the menu as PDF / file')
    else if (w.menuSource === 'none') add('Website', 0.15, 'Write the menu with the client', 'Dishes, short descriptions, prices.')
    add('Website', 0.3, `Fill the brief in Website Studio (${style.name} style) and generate the prompt`)
    add('Website', 0.55, `Build the website (${style.name})`, '', 'high')
    add('Website', 0.6, 'Write Impressum & Datenschutz', 'Use the legal details collected at the start.')
    if (w.languages === 'de-en') add('Website', 0.62, 'English version of all texts')
    add('Website', 0.75, `Send preview link to ${who} for feedback`, 'Save the link in the Website Studio project.')
    add('Website', 0.95, 'Apply feedback and launch the website 🚀', 'Connect domain, test on phone, check Impressum, add to Google profile.', 'high')
  }

  // ---- Google ----
  if (has('google')) {
    if (i.google.status === 'none') {
      add('Google', 0.02, 'Create Google Business profile and request verification', 'Verification can take days (postcard / video). Start early!', 'high')
      add('Google', 0.5, 'Finish Google profile after verification')
    } else if (i.google.status === 'no-access') {
      add('Google', 0.03, `Ask ${who} to give us manager access to the Google profile`, 'Business Profile → Settings → People and access → Add. Our email as Manager.', 'high')
    }
    add('Google', 0.45, 'Update Google profile: hours, photos, menu, website & booking links', 'Add 10+ good photos, correct categories, holiday hours.')
  }

  // ---- Reservations ----
  if (has('reservations')) {
    const t = i.reservations.tool
    if (t === 'form') add('Reservations', 0.6, 'Set up reservation form (goes to their email)', 'Test it with a fake booking. Show the owner where the requests arrive.')
    else if (t === 'phone') add('Reservations', 0.6, 'Make “Reserve by phone” buttons big on the site and Google')
    else {
      const name = { thefork: 'TheFork', opentable: 'OpenTable', quandoo: 'Quandoo' }[t]
      add('Reservations', 0.4, `Set up ${name} account and tables`, 'Opening hours, table layout, max group size.')
      add('Reservations', 0.65, `Connect ${name}: booking button on website + “Reserve” on Google`)
    }
  }

  // ---- NFC ----
  if (has('nfc')) {
    add('NFC cards', 0.15, `Order ${i.nfc.tables} NFC review cards${i.nfc.logo ? ' with their logo' : ''}`, 'Delivery takes 1–2 weeks, order early.', 'high', partner ?? i.lead)
    add('NFC cards', 0.85, 'Program the NFC cards with the Google review link', 'Test each card with iPhone and Android.')
    add('NFC cards', 1, 'Deliver cards, place them on the tables, show the staff')
  }

  // ---- Social ----
  if (has('social')) {
    const p = i.social.platforms.length ? i.social.platforms.join(' + ') : 'social'
    add('Social', 0.4, `Set up / clean up ${p} profile`, 'Bio, opening hours, link to website and booking, highlights (menu, location).')
    add('Social', 0.7, `Plan the first month of posts (${i.social.postsPerWeek}/week)`, 'Mix: dishes, team, behind the scenes, offers.')
  }

  // ---- Menu ----
  if (has('menu')) {
    add('Menu', 0.55, `Create digital menu page${i.menu.languages === 'de-en' ? ' (DE + EN)' : ''}`, 'With allergens and vegan / vegetarian labels.')
    if (i.menu.qr) add('Menu', 0.8, 'Make QR codes for the tables and print them')
  }

  // ---- Ordering ----
  if (has('ordering')) add('Ordering', 0.6, `Connect online ordering${i.ordering.platform ? ` (${i.ordering.platform})` : ''} and add an “Order” button`)

  // ---- After launch ----
  list.push({ key: 'after-1', group: 'After launch', title: `Check in with ${who}: happy? Ask for a Google review`, description: 'Two weeks after go-live. Also ask if they know other restaurant owners (referral!).', priority: 'medium', due: addDays(i.golive, 14), assignee: i.lead, include: true })

  return list.map((t) => ({ ...t, title: `${r.name} · ${t.title}` }))
}
