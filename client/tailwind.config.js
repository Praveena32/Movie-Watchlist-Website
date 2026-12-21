/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#E50914', dark: '#B80710' },
        canvas: '#101827',   // page background
        panel: '#182234',    // large panels, a step between canvas and surface
        surface: '#243044',  // cards, inputs, raised elements
        line: '#35445E',     // borders and dividers
        fg: '#F9FAFB',
        muted: '#A9B3C4',
        rating: '#FACC15',
        planned: '#94A3B8',
        watching: '#38BDF8',
        watched: '#34D399',
      },
      fontFamily: { sans: ['"Inter Variable"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
