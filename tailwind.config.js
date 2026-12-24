/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: {
          DEFAULT: '#12100D',
          900: '#0C0B09',
          800: '#12100D',
          700: '#1A1712',
          600: '#241F17',
          500: '#2E2820',
          400: '#3A3226',
        },
        gold: {
          DEFAULT: '#D4AF37',
          deep: '#C9A227',
          bright: '#E8C547',
          soft: '#F0DC9E',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Jost"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
