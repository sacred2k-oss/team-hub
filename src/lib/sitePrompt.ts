import { styleById, type SiteStyle } from './siteStyles'
import type { Restaurant } from './types'

/** Everything you fill in on the Website Studio form. */
export type Brief = {
  restaurantId: string
  name: string
  cuisine: string
  city: string
  address: string
  phone: string
  email: string
  hours: string
  tagline: string
  story: string
  dishes: string // one per line: "Dish | description | price"
  priceLevel: '€' | '€€' | '€€€' | '€€€€'
  styleId: string
  headingFont: string
  bodyFont: string
  colors: SiteStyle['colors']
  dark: boolean
  mood: string
  sections: string[]
  features: string[]
  languages: 'de' | 'de-en' | 'en'
  reservation: 'form' | 'external' | 'phone' | 'none'
  reservationUrl: string
  orderUrl: string
  instagram: string
  photos: 'placeholders' | 'client'
  target: 'html' | 'react' | 'builder'
  notes: string
}

export const SECTIONS: { id: string; label: string; hint: string }[] = [
  { id: 'hero', label: 'Hero', hint: 'Big first screen with name, tagline and main button' },
  { id: 'about', label: 'Our story', hint: 'Who they are, the family, the chef' },
  { id: 'menu', label: 'Menu', hint: 'Dishes with prices, grouped' },
  { id: 'gallery', label: 'Photo gallery', hint: 'Food & interior photos' },
  { id: 'reservation', label: 'Reservations', hint: 'Book a table' },
  { id: 'reviews', label: 'Google reviews', hint: '3 quotes + star rating' },
  { id: 'events', label: 'Events & catering', hint: 'Private dinners, parties' },
  { id: 'hours', label: 'Hours & location', hint: 'Opening hours, address, map' },
  { id: 'instagram', label: 'Instagram', hint: 'Latest posts / link' },
  { id: 'faq', label: 'FAQ', hint: 'Parking, vegan, dogs, groups…' },
  { id: 'contact', label: 'Contact', hint: 'Phone, email, WhatsApp' },
]

export const FEATURES: { id: string; label: string }[] = [
  { id: 'sticky-call', label: 'Sticky “Call” / “Book” button on phones' },
  { id: 'whatsapp', label: 'WhatsApp button' },
  { id: 'menu-pdf', label: 'Downloadable menu PDF too' },
  { id: 'veg-labels', label: 'Vegan / vegetarian / allergen labels' },
  { id: 'specials', label: '“Today’s special” box that’s easy to change' },
  { id: 'gift', label: 'Gift vouchers section' },
  { id: 'google-reviews', label: '“Leave us a Google review” link (works with our NFC cards)' },
  { id: 'animations', label: 'Subtle scroll animations' },
  { id: 'dark-toggle', label: 'Dark / light mode toggle' },
]

export const TARGETS: { id: Brief['target']; label: string; hint: string }[] = [
  { id: 'html', label: 'Single HTML file', hint: 'Claude / ChatGPT. One file, host anywhere (GitHub Pages, Netlify).' },
  { id: 'builder', label: 'Lovable / Bolt / v0', hint: 'AI app builders that make a full project.' },
  { id: 'react', label: 'React + Tailwind', hint: 'Vite project, for Claude Code or Cursor.' },
]

export function defaultBrief(styleId = 'trattoria'): Brief {
  const s = styleById(styleId)
  return {
    restaurantId: '',
    name: '',
    cuisine: '',
    city: '',
    address: '',
    phone: '',
    email: '',
    hours: 'Mon closed\nTue–Fri 12:00–14:30, 17:30–22:00\nSat–Sun 12:00–22:00',
    tagline: '',
    story: '',
    dishes: '',
    priceLevel: '€€',
    styleId: s.id,
    headingFont: s.fonts.heading,
    bodyFont: s.fonts.body,
    colors: { ...s.colors },
    dark: s.dark,
    mood: '',
    sections: ['hero', 'about', 'menu', 'reservation', 'reviews', 'hours', 'contact'],
    features: ['sticky-call', 'veg-labels', 'google-reviews'],
    languages: 'de-en',
    reservation: 'form',
    reservationUrl: '',
    orderUrl: '',
    instagram: '',
    photos: 'placeholders',
    target: 'html',
    notes: '',
  }
}

/** Switch style: take its fonts and colors, keep everything else. */
export function applyStyle(b: Brief, styleId: string): Brief {
  const s = styleById(styleId)
  return { ...b, styleId: s.id, headingFont: s.fonts.heading, bodyFont: s.fonts.body, colors: { ...s.colors }, dark: s.dark }
}

/** Fill the brief from a restaurant in the pipeline. */
export function fromRestaurant(b: Brief, r: Restaurant): Brief {
  // Use the answers from client onboarding if there are any.
  const w = (r.intake as { website?: { style?: string; languages?: 'de' | 'de-en'; photos?: string } } | null | undefined)?.website
  const base = w?.style ? applyStyle(b, w.style) : b
  return {
    ...base,
    languages: w?.languages ?? base.languages,
    photos: w?.photos === 'have' ? 'client' : w?.photos === 'stock' ? 'placeholders' : base.photos,
    restaurantId: r.id,
    name: r.name,
    city: r.city,
    phone: r.phone || b.phone,
    email: r.email || b.email,
  }
}

const line = (label: string, v: string) => (v.trim() ? `- **${label}:** ${v.trim()}\n` : '')

/** Turns the brief into a detailed prompt for an AI website builder. */
export function buildPrompt(b: Brief): string {
  const s = styleById(b.styleId)
  const name = b.name.trim() || '[RESTAURANT NAME]'
  const lang =
    b.languages === 'de' ? 'German only' : b.languages === 'en' ? 'English only' : 'German first, with an EN/DE language switch (all texts in both languages)'
  const dishes = b.dishes
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [dish, desc, price] = l.split('|').map((x) => x?.trim() ?? '')
      return `  - ${dish}${desc ? ` — ${desc}` : ''}${price ? ` — ${price.replace(/€/g, '')} €` : ''}`
    })
  const sectionText = b.sections
    .map((id, i) => {
      const sec = { hero: `Hero: full-height first screen with the name “${name}”, ${b.tagline ? `the tagline “${b.tagline}”` : 'a short, catchy tagline'}, one big photo and the main button (${b.reservation === 'none' ? 'Call us' : 'Book a table'}).`,
        about: 'Our story: short, warm text about the restaurant, its people and what makes it special, with one photo.',
        menu: `Menu: dishes grouped (starters, mains, desserts, drinks) with prices in € (German format, e.g. 14,50 €). ${b.features.includes('veg-labels') ? 'Small labels for vegan (VG), vegetarian (V) and an allergen note.' : ''}`,
        gallery: 'Photo gallery: 6–9 photos in a tasteful grid, tap to enlarge (lightbox), lazy-loaded.',
        reservation:
          b.reservation === 'form'
            ? 'Reservations: a simple form (name, date, time, number of guests, phone, message) that opens the visitor’s email app pre-filled to the restaurant (mailto) — no backend needed. Also show the phone number.'
            : b.reservation === 'external'
              ? `Reservations: a clear “Book a table” button that links to ${b.reservationUrl || '[BOOKING LINK]'} (opens in a new tab).`
              : 'Reservations: “Reserve by phone” with a big tap-to-call button.',
        reviews: `Google reviews: 3 short review quotes with 5 stars and a “See all reviews on Google” link${b.features.includes('google-reviews') ? ', plus a “Leave us a review” button' : ''}.`,
        events: 'Events & catering: private dinners, birthdays, company events, with a contact button.',
        hours: 'Hours & location: opening hours table (highlight today), address, “Get directions” button to Google Maps.',
        instagram: `Instagram: a strip of 6 square photos and a “Follow us” link${b.instagram ? ` to ${b.instagram}` : ''}.`,
        faq: 'FAQ: accordion with 5 questions (parking, vegan options, dogs, groups, payment methods).',
        contact: `Contact: phone (tap to call), email${b.features.includes('whatsapp') ? ', WhatsApp' : ''}, address.`,
      }[id]
      return sec ? `${i + 1}. ${sec}` : null
    })
    .filter(Boolean)
    .join('\n')

  const featureText = b.features
    .map((id) =>
      ({
        'sticky-call': 'On phones, a sticky bottom bar with “Call” and “Book a table” buttons.',
        whatsapp: `A floating WhatsApp button${b.phone ? ` (number ${b.phone})` : ''}.`,
        'menu-pdf': 'A “Download menu (PDF)” link next to the menu (use a placeholder link).',
        'veg-labels': 'Vegan / vegetarian icons and a short allergen notice under the menu.',
        specials: 'A small “Today’s special” box near the top whose text is in ONE clearly marked place in the code so the owner can change it easily.',
        gift: 'A “Gift vouchers” section with a button to ask by phone or email.',
        'google-reviews': 'A “Leave us a Google review” link (placeholder URL marked [GOOGLE REVIEW LINK]). We also put NFC review cards on the tables that point to the same link.',
        animations: 'Subtle fade/slide-in animations on scroll (respect prefers-reduced-motion).',
        'dark-toggle': 'A dark / light mode toggle.',
      })[id],
    )
    .filter(Boolean)
    .map((t) => `- ${t}`)
    .join('\n')

  const target = {
    html: `Deliver ONE complete \`index.html\` file with all CSS and JavaScript inside it (no build step, no frameworks). It must work by just opening the file and on any static host (GitHub Pages / Netlify). Use semantic HTML and modern CSS (custom properties for the colors, CSS grid/flex). Put the Impressum and Datenschutz as separate sections/modals reachable from the footer.`,
    builder: `Build it as a complete, polished website project. Keep it a static site (no database, no login). Make every text easy to edit later.`,
    react: `Build it with Vite + React + TypeScript + Tailwind CSS. One page with smooth scrolling between sections plus /impressum and /datenschutz pages. Keep the content (texts, menu, hours) in one \`content.ts\` file so it is easy to update. Static build, deployable to GitHub Pages / Netlify.`,
  }[b.target]

  return `# Build a restaurant website: ${name}

You are a senior web designer and front-end developer who builds websites for restaurants that look expensive, load fast and bring in reservations. Build a complete, production-ready, mobile-first website for the restaurant below. Most visitors are on their phone, often hungry and in a hurry: the most important actions (see the menu, book a table, call, find the way) must be one tap away.

## The restaurant
${line('Name', name)}${line('Cuisine', b.cuisine)}${line('City', b.city)}${line('Address', b.address)}${line('Phone', b.phone)}${line('Email', b.email)}${line('Price level', b.priceLevel)}${line('Tagline', b.tagline)}${line('Story', b.story)}${b.hours.trim() ? `- **Opening hours:**\n${b.hours.trim().split('\n').map((h) => `  - ${h.trim()}`).join('\n')}\n` : ''}${dishes.length ? `- **Signature dishes:**\n${dishes.join('\n')}\n` : ''}${line('Online ordering link', b.orderUrl)}${line('Instagram', b.instagram)}
If something is missing, invent realistic placeholder content that fits the style and mark it clearly with [BRACKETS] so we can replace it.

## Look & feel — “${s.name}” style
- **Mood:** ${s.mood}${b.mood.trim() ? `, ${b.mood.trim()}` : ''}
- **Fonts:** headings in **${b.headingFont}**, body text in **${b.bodyFont}**${s.fonts.accent ? `, small handwritten accents in **${s.fonts.accent}**` : ''}.
- **Colors:** background ${b.colors.bg}, surfaces/cards ${b.colors.surface}, text ${b.colors.text}, muted text ${b.colors.muted}, primary ${b.colors.primary}, accent ${b.colors.accent}. ${b.dark ? 'Dark theme.' : 'Light theme.'} Check that text contrast meets WCAG AA.
- **Corners:** ${s.radius === '0px' ? 'sharp, square corners' : `rounded, border radius about ${s.radius}`}.
- **Layout of the first screen:** ${s.layout === 'center' ? 'centered, calm, big photo behind or below the title' : s.layout === 'split' ? 'split: text and buttons on one side, big photo on the other (stacked on phones)' : 'poster-like: huge uppercase headline, bold color blocks, photo cut-outs'}.
- **Photos:** ${b.photos === 'client' ? 'we will add the restaurant’s own photos. Use clearly named placeholders (e.g. `hero.jpg`, `dish-1.jpg`) with a neutral background color and describe what photo goes where in an HTML comment.' : `use high-quality free placeholder food photos (e.g. from Unsplash) that match: ${s.imagery}. Mark each image with a comment so we can swap in real photos later.`}
- It must look hand-crafted and premium, not like a template. Generous spacing, a clear visual rhythm, consistent sizes.

## Sections (in this order)
${sectionText || '1. Hero\n2. Menu\n3. Hours & location'}
Footer: name, address, phone, opening hours (short), social links, and links to **Impressum** and **Datenschutz**.

## Features
${featureText || '- (none extra)'}

## Language
- ${lang}.
- Write natural, appetizing copy — short sentences, no clichés like “culinary journey”.

## Must-haves for a website in Germany
- **Impressum** (legal notice, required by § 5 DDG): owner name, address, phone, email, VAT ID — with [PLACEHOLDERS].
- **Datenschutzerklärung** (privacy policy, GDPR/DSGVO) with placeholders, matching what the site actually uses.
- **No tracking and no cookies** by default, so no cookie banner is needed.
- **Fonts must be self-hosted** (or use a system-font fallback) — do NOT load Google Fonts from Google's servers (German courts have fined this). Add a comment explaining where to put the font files.
- **Google Maps:** do not embed it directly. Use a static map image or a “Show map” button that loads the map only after a click (2-click solution), or just a “Get directions” link.

## Technical quality
- Mobile-first, looks great from 360px phones to large desktops.
- Fast: lazy-load images, use \`width\`/\`height\` on images, no heavy libraries. Aim for a Lighthouse score above 90.
- SEO: proper \`<title>\` and meta description in the site language, Open Graph tags (image, title, description), and **schema.org \`Restaurant\` JSON-LD** with name, address, phone, opening hours, servesCuisine, priceRange and menu URL.
- Accessibility: semantic HTML, alt texts, visible focus styles, buttons big enough to tap (44px).
- Phone numbers as \`tel:\` links, email as \`mailto:\` links, address links to Google Maps directions.
- A favicon based on the restaurant’s initial in the primary color.

## Deliverable
${target}

${b.notes.trim() ? `## Extra wishes from the customer\n${b.notes.trim()}\n\n` : ''}When you are done, list: (1) every [PLACEHOLDER] we still need to fill in, and (2) which photos we need from the restaurant.`
}
