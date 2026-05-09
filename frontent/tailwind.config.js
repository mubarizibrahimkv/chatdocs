/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'chat-primary': '#075e52',
        'chat-secondary': '#0b5166',
        'chat-accent': '#106980',
      },
      animation: {
        'pulse-delay-75': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) 0.75s infinite',
        'pulse-delay-150': 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) 0.15s infinite',
      },
      keyframes: {
        'pulse-delay-75': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        'pulse-delay-150': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        }
      }
    },
  },
  plugins: [],
}
