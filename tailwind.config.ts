import type { Config } from 'tailwindcss';

// Design tokens. Every colour, radius and shadow in the app comes from here,
// so most components look better without being edited.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Deep teal: primary buttons, icon tiles, focus rings.
        brand: {
          50: '#ecf6f3',
          100: '#d2ebe4',
          600: '#3fb596', // navbar logo (light, so it stands out on the navy bar)
          700: '#34a285', // main: primary buttons, login logo (was #1a6252, too dark)
          800: '#2b8a71', // button hover: a little darker than the main color
        },
        // Light blue-grey page background (cards are white on top of it).
        canvas: '#eef3f9',
        // Only these two shades change: a cooler table-header grey and a deep navy "ink"
        // for the top bar, text and dark buttons. Other slate shades keep Tailwind defaults.
        slate: {
          50: '#f5f7fa',
          900: '#121a2e',
        },
      },
      // Plus Jakarta Sans is self-hosted by the @fontsource-variable package (see layout.tsx), so the
      // CSP rule font-src 'self' still holds. The system fonts are the fallback while it loads.
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans Variable"',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif',
        ],
      },
      borderRadius: {
        DEFAULT: '0.5rem', // buttons, inputs
        lg: '0.75rem',
        xl: '1rem', // cards and tables
      },
      // A soft lift plus a hairline edge: white cards separate cleanly from the page background.
      boxShadow: {
        DEFAULT:
          '0 1px 2px 0 rgb(18 26 46 / 0.04), 0 4px 14px -4px rgb(18 26 46 / 0.08), 0 0 0 1px rgb(18 26 46 / 0.04)',
      },
      borderColor: {
        DEFAULT: '#e2e8f0',
      },
    },
  },
  plugins: [],
};

export default config;