/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#060913',
          900: '#0b1120',
          850: '#0f172a',
          800: '#162036',
        },
      },
      boxShadow: {
        glow: '0 0 32px -6px rgba(139, 92, 246, 0.35)',
        'glow-cyan': '0 0 28px -6px rgba(6, 182, 212, 0.30)',
      },
    },
  },
  plugins: [],
};
