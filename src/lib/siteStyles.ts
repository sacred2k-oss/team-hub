/**
 * Website style presets for the Website Studio.
 * Each one is a ready-made "look" you can show a customer and then turn into a prompt.
 */
export type Layout = 'center' | 'split' | 'poster'

export type SiteStyle = {
  id: string
  name: string
  short: string // one-line pitch for the customer
  goodFor: string
  mood: string // words that go into the prompt
  layout: Layout
  dark: boolean
  fonts: { heading: string; body: string; accent?: string }
  colors: { bg: string; surface: string; text: string; muted: string; primary: string; accent: string }
  radius: string
  imagery: string
  sample: {
    name: string
    cuisine: string
    tagline: string
    story: string
    dishes: { name: string; desc: string; price: string }[]
  }
}

export const SITE_STYLES: SiteStyle[] = [
  {
    id: 'fine',
    name: 'Fine dining',
    short: 'Quiet luxury. Dark, gold, lots of space.',
    goodFor: 'Upscale restaurants, steakhouses, tasting menus, wine bars',
    mood: 'elegant, quiet luxury, calm, generous whitespace, slow fades, thin gold lines, very little text',
    layout: 'center',
    dark: true,
    fonts: { heading: 'Cormorant Garamond', body: 'Montserrat' },
    colors: { bg: '#0e0d0b', surface: '#17150f', text: '#efe7d6', muted: '#a49a86', primary: '#c8a96a', accent: '#7a1f2b' },
    radius: '0px',
    imagery: 'moody, low-light close-ups of plated dishes and wine glasses, dark backgrounds, candlelight',
    sample: {
      name: 'Maison Lumière',
      cuisine: 'Modern French',
      tagline: 'An evening to remember.',
      story: 'Seasonal French cuisine with local ingredients, served in an intimate room with twelve tables.',
      dishes: [
        { name: 'Beef tartare', desc: 'Smoked egg yolk, capers, brioche', price: '24' },
        { name: 'Turbot', desc: 'Beurre blanc, sea fennel, potato', price: '42' },
        { name: 'Chocolate', desc: '70% Valrhona, hazelnut, sea salt', price: '16' },
      ],
    },
  },
  {
    id: 'trattoria',
    name: 'Warm trattoria',
    short: 'Family table. Cream, terracotta, handwritten touches.',
    goodFor: 'Italian, Mediterranean, family restaurants, wine taverns',
    mood: 'warm, homely, rustic, family-run, handwritten notes, a bit of texture like paper and linen',
    layout: 'split',
    dark: false,
    fonts: { heading: 'Playfair Display', body: 'Lora', accent: 'Caveat' },
    colors: { bg: '#fbf5ec', surface: '#f3e9d9', text: '#2b2118', muted: '#7b6a58', primary: '#a63d2a', accent: '#6b7d3a' },
    radius: '14px',
    imagery: 'sunny, warm photos of pasta, pizza from the oven, wooden tables, family and staff laughing',
    sample: {
      name: 'Trattoria da Marco',
      cuisine: 'Italian',
      tagline: 'Come hungry, leave happy.',
      story: 'Since 1998 Marco and his family cook the recipes of his nonna from Puglia, with fresh pasta made every morning.',
      dishes: [
        { name: 'Orecchiette', desc: 'Cime di rapa, garlic, chili', price: '14,50' },
        { name: 'Pizza Diavola', desc: 'Spicy salami, fior di latte, basil', price: '13' },
        { name: 'Tiramisù', desc: 'The nonna recipe', price: '7,50' },
      ],
    },
  },
  {
    id: 'modern',
    name: 'Modern minimal',
    short: 'Clean, white, confident type. Feels new.',
    goodFor: 'Bistros, poke & bowls, specialty restaurants, new openings',
    mood: 'clean, modern, confident, big typography, strict grid, lots of white, one strong accent color',
    layout: 'split',
    dark: false,
    fonts: { heading: 'Space Grotesk', body: 'DM Sans' },
    colors: { bg: '#ffffff', surface: '#f3f3f1', text: '#111111', muted: '#6b6b6b', primary: '#111111', accent: '#ff5a36' },
    radius: '20px',
    imagery: 'bright, top-down food photography on neutral backgrounds, clean and colorful',
    sample: {
      name: 'BOWL & CO',
      cuisine: 'Fresh bowls',
      tagline: 'Fresh. Fast. Feel good.',
      story: 'Bowls built from seasonal vegetables, proper protein and our house sauces. Eat in or take away.',
      dishes: [
        { name: 'Salmon Poke', desc: 'Sushi rice, edamame, mango, ponzu', price: '13,90' },
        { name: 'Green Goddess', desc: 'Quinoa, avocado, tahini, herbs', price: '11,90' },
        { name: 'Chicken Teriyaki', desc: 'Rice, broccoli, sesame', price: '12,50' },
      ],
    },
  },
  {
    id: 'street',
    name: 'Street food bold',
    short: 'Loud, yellow, huge letters. Impossible to miss.',
    goodFor: 'Burgers, döner, tacos, food trucks, late-night spots',
    mood: 'loud, playful, bold, huge uppercase headlines, sticker-like labels, thick borders, high contrast',
    layout: 'poster',
    dark: true,
    fonts: { heading: 'Bebas Neue', body: 'Space Grotesk' },
    colors: { bg: '#111111', surface: '#1c1c1c', text: '#ffffff', muted: '#a3a3a3', primary: '#ffd400', accent: '#ff3b30' },
    radius: '6px',
    imagery: 'close, juicy, high-contrast shots of burgers and fries, neon, cheese pulls',
    sample: {
      name: 'SMASH BROS',
      cuisine: 'Smash burgers',
      tagline: 'Smashed. Not sorry.',
      story: 'Two patties, smashed thin on a screaming hot grill, crispy edges, melted cheese. That is the whole idea.',
      dishes: [
        { name: 'The Classic', desc: 'Double smash, cheese, pickles, house sauce', price: '10,90' },
        { name: 'Hot Bro', desc: 'Jalapeños, chili mayo, crispy onions', price: '11,90' },
        { name: 'Loaded fries', desc: 'Cheese sauce, bacon bits, spring onion', price: '6,50' },
      ],
    },
  },
  {
    id: 'zen',
    name: 'Asian zen',
    short: 'Calm paper tones, ink red, clean lines.',
    goodFor: 'Sushi, ramen, Vietnamese, Thai, Korean',
    mood: 'calm, balanced, minimal, paper and ink, red stamp accents, careful spacing, subtle vertical lines',
    layout: 'center',
    dark: false,
    fonts: { heading: 'Shippori Mincho', body: 'Noto Sans' },
    colors: { bg: '#f4f1ea', surface: '#ebe5d9', text: '#1f2a2e', muted: '#6c6f68', primary: '#b5332e', accent: '#1f2a2e' },
    radius: '4px',
    imagery: 'steam rising from ramen bowls, chopsticks, clean wooden counters, soft natural light',
    sample: {
      name: 'Ramen Kaze',
      cuisine: 'Japanese ramen',
      tagline: 'Broth simmered for 18 hours.',
      story: 'Tonkotsu, shoyu and miso ramen with noodles from our own kitchen. Small menu, done properly.',
      dishes: [
        { name: 'Tonkotsu', desc: 'Pork broth, chashu, ajitama egg', price: '15,50' },
        { name: 'Miso Vegan', desc: 'Sesame miso, tofu, corn, nori', price: '14' },
        { name: 'Gyoza', desc: '6 pieces, crispy, ponzu dip', price: '6,90' },
      ],
    },
  },
  {
    id: 'cafe',
    name: 'Café & brunch',
    short: 'Soft, friendly, rounded. Sunday morning feeling.',
    goodFor: 'Cafés, brunch spots, bakeries, ice cream',
    mood: 'soft, friendly, cheerful, rounded shapes, pastel colors, small playful illustrations, relaxed',
    layout: 'split',
    dark: false,
    fonts: { heading: 'Fraunces', body: 'Nunito' },
    colors: { bg: '#fff8f0', surface: '#fdeee0', text: '#3d2b25', muted: '#8a7068', primary: '#e07a5f', accent: '#81b29a' },
    radius: '28px',
    imagery: 'bright morning light, latte art, pancakes, pastries, plants, people smiling',
    sample: {
      name: 'Café Sonne',
      cuisine: 'Café & brunch',
      tagline: 'Good mornings start here.',
      story: 'Specialty coffee, homemade cakes and brunch all day long. Dogs and laptops welcome.',
      dishes: [
        { name: 'Sonne Brunch', desc: 'Eggs your way, avocado, sourdough', price: '12,90' },
        { name: 'Buttermilk pancakes', desc: 'Berries, maple, whipped cream', price: '9,50' },
        { name: 'Flat white', desc: 'Our house espresso blend', price: '3,80' },
      ],
    },
  },
  {
    id: 'gasthaus',
    name: 'German Gasthaus',
    short: 'Traditional and trusted. Forest green, brass, classic serif.',
    goodFor: 'German cuisine, beer gardens, Brauhaus, country inns',
    mood: 'traditional, trustworthy, cozy, classic serif type, forest green and brass, wood and beer garden feeling',
    layout: 'center',
    dark: false,
    fonts: { heading: 'Libre Baskerville', body: 'Source Sans 3' },
    colors: { bg: '#f6f1e7', surface: '#ece3d2', text: '#1f2a22', muted: '#6b6a5c', primary: '#2f4a3a', accent: '#b8862b' },
    radius: '8px',
    imagery: 'schnitzel and roast on rustic plates, beer garden under chestnut trees, wooden interior',
    sample: {
      name: 'Gasthaus zur Linde',
      cuisine: 'German',
      tagline: 'Gemütlichkeit seit 1887.',
      story: 'Regional dishes, our own beer garden under the old linden tree and beer from the brewery next door.',
      dishes: [
        { name: 'Wiener Schnitzel', desc: 'Potato salad, cranberries, lemon', price: '21,50' },
        { name: 'Schweinebraten', desc: 'Dark beer sauce, dumplings, cabbage', price: '18,90' },
        { name: 'Apfelstrudel', desc: 'Vanilla sauce, cream', price: '7,50' },
      ],
    },
  },
]

export const styleById = (id: string) => SITE_STYLES.find((s) => s.id === id) ?? SITE_STYLES[2]

/** Fonts you can pick in the builder (all free Google Fonts). */
export const FONT_CHOICES = [
  'Cormorant Garamond',
  'Playfair Display',
  'Libre Baskerville',
  'Fraunces',
  'Shippori Mincho',
  'Lora',
  'Space Grotesk',
  'DM Sans',
  'Montserrat',
  'Nunito',
  'Noto Sans',
  'Source Sans 3',
  'Bebas Neue',
  'Caveat',
]

const loaded = new Set<string>()
const SINGLE_WEIGHT = new Set(['Bebas Neue'])
/** Load Google Fonts on demand (only inside the app, for previews). One link per font so one bad name can't break the rest. */
export function loadFonts(families: (string | undefined)[]) {
  for (const f of families) {
    if (!f || loaded.has(f)) continue
    loaded.add(f)
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    const fam = encodeURIComponent(f).replace(/%20/g, '+')
    link.href = `https://fonts.googleapis.com/css2?family=${fam}${SINGLE_WEIGHT.has(f) ? '' : ':wght@400;600;700'}&display=swap`
    document.head.appendChild(link)
  }
}
