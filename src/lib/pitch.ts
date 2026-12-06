import { useCallback } from 'react'
import { useData } from './data'

/**
 * Everything shown in the client presentation that you may want to change:
 * agency name, packages, prices, extras, promises, contact.
 * Saved in Supabase (app_settings, id = 'pitch') so both of you see the same.
 */
export type Lang = 'de' | 'en'
export type L = { de: string; en: string }
export type Pkg = {
  id: string
  name: string
  price: number // per month, €
  setup: number // one-time, €
  recommended: boolean
  features: { de: string[]; en: string[] }
}
export type PitchSettings = {
  agencyName: string
  tagline: L
  email: string
  phone: string
  website: string
  packages: Pkg[]
  extras: { de: string; en: string; price: string }[]
  promises: { de: string[]; en: string[] }
  defaultLang: Lang
}

export const DEFAULT_PITCH: PitchSettings = {
  agencyName: 'Your Agency',
  tagline: { de: 'Mehr Gäste. Weniger Aufwand.', en: 'More guests. Less hassle.' },
  email: '',
  phone: '',
  website: '',
  packages: [
    {
      id: 'start',
      name: 'Start',
      price: 49,
      setup: 0,
      recommended: false,
      features: {
        de: ['Google-Profil optimiert & gepflegt', '10 NFC-Bewertungskarten', 'Öffnungszeiten & Fotos immer aktuell', 'Monatlicher Kurz-Check'],
        en: ['Google profile optimised & kept up to date', '10 NFC review cards', 'Opening hours & photos always current', 'Short monthly check'],
      },
    },
    {
      id: 'complete',
      name: 'Komplett',
      price: 79,
      setup: 0,
      recommended: true,
      features: {
        de: ['Alles aus Start', 'Moderne Website inkl. Domain & Hosting', 'Online-Reservierungen', 'Digitale Speisekarte + QR-Codes', 'Änderungen auf Zuruf'],
        en: ['Everything in Start', 'Modern website incl. domain & hosting', 'Online reservations', 'Digital menu + QR codes', 'Changes whenever you ask'],
      },
    },
    {
      id: 'premium',
      name: 'Premium',
      price: 129,
      setup: 0,
      recommended: false,
      features: {
        de: ['Alles aus Komplett', 'Social Media: 2 Posts pro Woche', 'Professionelles Foto-Shooting', 'Persönlicher Ansprechpartner, Antwort in 24h'],
        en: ['Everything in Complete', 'Social media: 2 posts per week', 'Professional photo shoot', 'Personal contact, reply within 24h'],
      },
    },
  ],
  extras: [
    { de: 'Foto-Shooting (einmalig)', en: 'Photo shoot (one-time)', price: '290 €' },
    { de: 'Logo-Design', en: 'Logo design', price: '190 €' },
    { de: 'Weitere NFC-Karten', en: 'Extra NFC cards', price: '5 € / Stück' },
  ],
  promises: {
    de: ['Keine Einrichtungsgebühr', 'Monatlich kündbar', 'Die Domain gehört Ihnen', 'Live in ca. 3 Wochen'],
    en: ['No setup fee', 'Cancel any month', 'You own your domain', 'Live in about 3 weeks'],
  },
  defaultLang: 'de',
}

/** Read + save the presentation settings (falls back to the defaults above). */
export function usePitch() {
  const { settings } = useData()
  const row = settings.rows.find((r) => r.id === 'pitch')
  const value: PitchSettings = { ...DEFAULT_PITCH, ...((row?.value as Partial<PitchSettings>) ?? {}) }
  const save = useCallback(
    async (v: PitchSettings) => {
      const payload = v as unknown as Record<string, unknown>
      return row ? settings.update('pitch', { value: payload }) : !!(await settings.insert({ id: 'pitch', value: payload }))
    },
    [row, settings],
  )
  return { pitch: value, save, canSave: !settings.missing, loading: settings.loading }
}

/** Slide texts in both languages. */
export const T = {
  preparedFor: { de: 'Vorbereitet für', en: 'Prepared for' },
  forYourRestaurant: { de: 'Ihr Restaurant – online auf dem nächsten Level', en: 'Your restaurant – online, done right' },
  whyTitle: { de: 'Gäste entscheiden online.', en: 'Guests decide online.' },
  why: {
    de: [
      ['🔍', 'Zuerst Google', 'Bevor jemand reserviert, schaut er Bewertungen, Fotos und Öffnungszeiten an.'],
      ['📱', 'Am Handy', 'Die Website muss auf dem Handy schnell sein: Speisekarte, Anrufen, Route – ein Tipp.'],
      ['⭐', 'Bewertungen zählen', 'Mehr gute Bewertungen = weiter oben bei Google = mehr Gäste.'],
    ],
    en: [
      ['🔍', 'Google first', 'Before booking, people check reviews, photos and opening hours.'],
      ['📱', 'On the phone', 'The website must be fast on a phone: menu, call, directions – one tap.'],
      ['⭐', 'Reviews matter', 'More good reviews = higher on Google = more guests.'],
    ],
  },
  whatTitle: { de: 'Das machen wir für', en: 'What we do for' },
  services: {
    website: { de: ['Website', 'Modern, schnell, fürs Handy gemacht. Mit Speisekarte, Reservierung und Impressum.'], en: ['Website', 'Modern, fast, made for phones. With menu, booking and all legal pages.'] },
    google: { de: ['Google-Profil', 'Richtige Zeiten, schöne Fotos, Speisekarte und Links – wir pflegen es.'], en: ['Google profile', 'Correct hours, great photos, menu and links – we keep it up to date.'] },
    reservations: { de: ['Online-Reservierung', 'Gäste buchen rund um die Uhr, Sie bekommen die Anfrage direkt.'], en: ['Online booking', 'Guests book 24/7, requests arrive straight to you.'] },
    nfc: { de: ['NFC-Bewertungskarten', 'Handy an die Karte halten → Google-Bewertung. Mehr Sterne, ohne Nachfragen.'], en: ['NFC review cards', 'Tap the phone on the card → Google review. More stars, no asking.'] },
    menu: { de: ['Digitale Speisekarte', 'Immer aktuell, mehrsprachig, mit QR-Code am Tisch.'], en: ['Digital menu', 'Always current, multilingual, with a QR code on the table.'] },
    social: { de: ['Social Media', 'Instagram & Co. mit regelmäßigen Posts, die Hunger machen.'], en: ['Social media', 'Instagram & co. with regular posts that make people hungry.'] },
  } as Record<string, { de: [string, string]; en: [string, string] }>,
  previewTitle: { de: 'So könnte es aussehen', en: 'This is how it could look' },
  previewSub: { de: 'Ein erster Entwurf – Farben, Schrift und Fotos passen wir an Sie an.', en: 'A first draft – colours, fonts and photos are made to fit you.' },
  stylesTitle: { de: 'Wählen Sie Ihren Stil', en: 'Pick your style' },
  workTitle: { de: 'Unsere Arbeit', en: 'Our work' },
  howTitle: { de: 'So läuft es ab', en: 'How it works' },
  steps: {
    de: [
      ['Woche 1', 'Kennenlernen', 'Kurzes Gespräch, Fotos, Speisekarte, Ihre Wünsche.'],
      ['Woche 2', 'Bauen', 'Wir bauen Website, Google-Profil und Reservierung.'],
      ['Woche 3', 'Feedback', 'Sie sehen alles vorab und sagen, was wir ändern sollen.'],
      ['Live 🚀', 'Start', 'Alles geht online. Danach kümmern wir uns jeden Monat.'],
    ],
    en: [
      ['Week 1', 'Get to know', 'Short call, photos, menu, your wishes.'],
      ['Week 2', 'Build', 'We build the website, Google profile and booking.'],
      ['Week 3', 'Feedback', 'You see everything first and tell us what to change.'],
      ['Live 🚀', 'Launch', 'Everything goes online. Then we take care of it every month.'],
    ],
  },
  pricesTitle: { de: 'Pakete & Preise', en: 'Packages & prices' },
  perMonth: { de: '/ Monat', en: '/ month' },
  setupFee: { de: 'Einrichtung', en: 'Setup' },
  free: { de: 'kostenlos', en: 'free' },
  recommended: { de: 'Empfohlen', en: 'Recommended' },
  extrasTitle: { de: 'Extras', en: 'Extras' },
  allPrices: { de: 'Alle Preise zzgl. MwSt.', en: 'All prices plus VAT.' },
  nextTitle: { de: 'Nächste Schritte', en: 'Next steps' },
  next: {
    de: ['Paket auswählen', '30 Minuten Kick-off', 'In ca. 3 Wochen online'],
    en: ['Pick a package', '30-minute kickoff', 'Online in about 3 weeks'],
  },
  thanks: { de: 'Vielen Dank!', en: 'Thank you!' },
  questions: { de: 'Fragen? Einfach melden.', en: 'Questions? Just reach out.' },
}
