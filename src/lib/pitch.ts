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
      id: 'basis',
      name: 'Basis',
      price: 39,
      setup: 0,
      recommended: false,
      features: {
        de: [
          'Google-Profil einrichten & aktuell halten',
          'Öffnungszeiten, Feiertage, Speisekarte & Links',
          '10 NFC-Bewertungskarten für die Tische',
          'Digitale Speisekarte mit QR-Code',
          'Kleine Änderungen per WhatsApp',
        ],
        en: [
          'Google profile set up & kept up to date',
          'Opening hours, holidays, menu & links',
          '10 NFC review cards for the tables',
          'Digital menu with QR code',
          'Small changes via WhatsApp',
        ],
      },
    },
    {
      id: 'komplett',
      name: 'Komplett',
      price: 79,
      setup: 0,
      recommended: true,
      features: {
        de: [
          'Alles aus Basis',
          'Eigene Website – fürs Handy gemacht',
          'Domain, Hosting & SSL inklusive',
          'Online-Reservierung (Anfrage per E-Mail)',
          'Impressum & Datenschutz, DSGVO-sauber',
          'Änderungen an der Website inklusive',
        ],
        en: [
          'Everything in Basis',
          'Your own website – made for phones',
          'Domain, hosting & SSL included',
          'Online booking (requests by email)',
          'Legal pages (Impressum, privacy), GDPR-ready',
          'Website changes included',
        ],
      },
    },
    {
      id: 'plus',
      name: 'Plus',
      price: 119,
      setup: 0,
      recommended: false,
      features: {
        de: [
          'Alles aus Komplett',
          'Website zweisprachig (DE + EN)',
          'Reservierungssystem verbunden (z. B. TheFork, OpenTable)',
          'Online-Bestellung / Abholung eingerichtet',
          '20 NFC-Bewertungskarten',
          'Bevorzugter Support – Antwort am selben Tag',
        ],
        en: [
          'Everything in Komplett',
          'Website in two languages (DE + EN)',
          'Booking system connected (e.g. TheFork, OpenTable)',
          'Online ordering / pickup set up',
          '20 NFC review cards',
          'Priority support – same-day reply',
        ],
      },
    },
  ],
  extras: [
    { de: 'Weitere NFC-Karten (pro Stück)', en: 'Extra NFC cards (each)', price: '5 €' },
    { de: 'Papier-Speisekarte digitalisieren (einmalig)', en: 'Digitise a paper menu (one-time)', price: '49 €' },
    { de: 'Weitere Sprache auf der Website (einmalig)', en: 'Extra website language (one-time)', price: '49 €' },
  ],
  promises: {
    de: ['Keine Einrichtungsgebühr', 'Monatlich kündbar', 'Die Domain gehört Ihnen', 'Live in ca. 2–3 Wochen'],
    en: ['No setup fee', 'Cancel any month', 'You own your domain', 'Live in about 2–3 weeks'],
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
      ['🔍', 'Zuerst Google', 'Bevor jemand reserviert, prüft er Bewertungen, Öffnungszeiten und die Speisekarte.'],
      ['📱', 'Am Handy', 'Die Website muss auf dem Handy schnell sein: Speisekarte, Anrufen, Route – ein Tipp.'],
      ['⭐', 'Bewertungen zählen', 'Mehr gute Bewertungen = weiter oben bei Google = mehr Gäste.'],
    ],
    en: [
      ['🔍', 'Google first', 'Before booking, people check reviews, opening hours and the menu.'],
      ['📱', 'On the phone', 'The website must be fast on a phone: menu, call, directions – one tap.'],
      ['⭐', 'Reviews matter', 'More good reviews = higher on Google = more guests.'],
    ],
  },
  whatTitle: { de: 'Das machen wir für', en: 'What we do for' },
  services: {
    website: { de: ['Website', 'Modern, schnell, fürs Handy gemacht. Mit Speisekarte, Reservierung und Impressum.'], en: ['Website', 'Modern, fast, made for phones. With menu, booking and all legal pages.'] },
    google: { de: ['Google-Profil', 'Richtige Öffnungszeiten, Speisekarte, Reservierungs-Link – wir richten es ein und halten es aktuell.'], en: ['Google profile', 'Correct hours, menu, booking link – we set it up and keep it current.'] },
    reservations: { de: ['Online-Reservierung', 'Gäste buchen rund um die Uhr, Sie bekommen die Anfrage direkt.'], en: ['Online booking', 'Guests book 24/7, requests arrive straight to you.'] },
    nfc: { de: ['NFC-Bewertungskarten', 'Handy an die Karte halten → Google-Bewertung. Mehr Sterne, ohne Nachfragen.'], en: ['NFC review cards', 'Tap the phone on the card → Google review. More stars, no asking.'] },
    menu: { de: ['Digitale Speisekarte', 'Immer aktuell, mehrsprachig, mit QR-Code am Tisch.'], en: ['Digital menu', 'Always current, multilingual, with a QR code on the table.'] },
    ordering: { de: ['Online-Bestellung', 'Bestellen zum Abholen oder Liefern – eingerichtet und mit Website & Google verbunden.'], en: ['Online ordering', 'Pickup or delivery orders – set up and linked to your website & Google.'] },
  } as Record<string, { de: [string, string]; en: [string, string] }>,
  previewTitle: { de: 'So könnte es aussehen', en: 'This is how it could look' },
  previewSub: { de: 'Ein erster Entwurf – Farben und Schrift passen wir an Sie an. Wir nutzen Ihre eigenen Fotos.', en: 'A first draft – colours and fonts are made to fit you. We use your own photos.' },
  stylesTitle: { de: 'Wählen Sie Ihren Stil', en: 'Pick your style' },
  workTitle: { de: 'Unsere Arbeit', en: 'Our work' },
  howTitle: { de: 'So läuft es ab', en: 'How it works' },
  steps: {
    de: [
      ['Woche 1', 'Kennenlernen', 'Kurzes Gespräch: Speisekarte, Öffnungszeiten, Ihre Wünsche.'],
      ['Woche 2', 'Bauen', 'Wir bauen Website, Google-Profil und Reservierung.'],
      ['Woche 3', 'Feedback', 'Sie sehen alles vorab und sagen, was wir ändern sollen.'],
      ['Live 🚀', 'Start', 'Alles geht online. Danach kümmern wir uns jeden Monat.'],
    ],
    en: [
      ['Week 1', 'Get to know', 'Short call: menu, opening hours, your wishes.'],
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
    de: ['Paket auswählen', '30 Minuten Kick-off', 'In ca. 2–3 Wochen online'],
    en: ['Pick a package', '30-minute kickoff', 'Online in about 2–3 weeks'],
  },
  thanks: { de: 'Vielen Dank!', en: 'Thank you!' },
  questions: { de: 'Fragen? Einfach melden.', en: 'Questions? Just reach out.' },
}
