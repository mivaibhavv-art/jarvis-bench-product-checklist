/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Instrument Serif"', 'Georgia', 'serif'],
      },
      colors: {
        // Brand blue. Change these to the exact brand hex if needed.
        brand: {
          50: '#eef3ff',
          100: '#dce6ff',
          200: '#b9ccff',
          300: '#8eabff',
          400: '#5b82ff',
          500: '#2f5bff',
          600: '#1d44eb',
          700: '#1734c2',
          800: '#172f99',
          900: '#172c78',
        },
        cream: { 50: '#fbfaf7', 100: '#f6f3ec', 200: '#ece7db' },
        ink: '#0b0b0f',
      },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.9) inset, 0 1px 2px rgba(15,15,30,0.04), 0 12px 32px -14px rgba(15,15,40,0.14)',
        lift: '0 1px 0 0 rgba(255,255,255,0.9) inset, 0 2px 4px rgba(15,15,30,0.05), 0 22px 44px -18px rgba(15,15,40,0.22)',
        brand: '0 8px 22px -8px rgba(47,91,255,0.55)',
      },
    },
  },
  plugins: [],
}
