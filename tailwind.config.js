/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      // Cozy night-camp theme. The whole app uses "zinc" and "indigo" class
      // names, so redefining them here re-colors every page at once:
      //   zinc   -> warm night tones (wood, ash, smoke, cream text)
      //   indigo -> campfire ember orange
      colors: {
        zinc: {
          50: '#f8f3ea',
          100: '#f1e8d8',
          200: '#e0d3bd',
          300: '#c8b89e',
          400: '#a3947c',
          500: '#7a6e5d',
          600: '#574e43',
          700: '#3b352e',
          800: '#29241f',
          900: '#1b1814',
          950: '#100e0c',
        },
        indigo: {
          50: '#fff6ec',
          100: '#ffe9d1',
          200: '#fed0a2',
          300: '#fdb26b',
          400: '#f9953f',
          500: '#ee7a24',
          600: '#cf611a',
          700: '#a84b17',
          800: '#853c18',
          900: '#6b3217',
          950: '#3a170a',
        },
      },
      fontFamily: {
        arabic: ['Amiri', 'serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
