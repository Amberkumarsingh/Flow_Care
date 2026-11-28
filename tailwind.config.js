/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        fc: {
          primary: '#386868',
          mid: '#509090',
          sage: '#80B0B0',
          sky: '#98B8D8',
          bg: '#F4F5F0',
          slate: '#1F3B3B'
        }
      },
      fontFamily: {
        sans: ['"Mulish"', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
