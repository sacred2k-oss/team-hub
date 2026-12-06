/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    // Terminal look: sharp corners everywhere (round things like avatars stay round).
    borderRadius: {
      none: '0px',
      sm: '1px',
      DEFAULT: '2px',
      md: '2px',
      lg: '2px',
      xl: '2px',
      '2xl': '3px',
      '3xl': '4px',
      full: '9999px',
    },
    extend: {
      // The whole app uses "zinc" and "indigo" class names, so redefining them
      // here re-colors every page at once:
      //   zinc   -> neutral blacks and greys
      //   indigo -> terminal amber
      colors: {
        zinc: {
          50: '#fafafa',
          100: '#ececec',
          200: '#d2d2d2',
          300: '#b4b4b4',
          400: '#8a8a8a',
          500: '#686868',
          600: '#4a4a4a',
          700: '#333333',
          800: '#222222',
          900: '#111111',
          950: '#060606',
        },
        indigo: {
          50: '#fff7e6',
          100: '#ffecc2',
          200: '#ffd98a',
          300: '#ffc24d',
          400: '#ffad1f',
          500: '#ff9900',
          600: '#e07f00',
          700: '#b36300',
          800: '#804600',
          900: '#4d2a00',
          950: '#2b1700',
        },
      },
      fontFamily: {
        arabic: ['Amiri', 'serif'],
        display: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['"IBM Plex Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
}
