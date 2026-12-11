/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/context/**/*.{js,ts,jsx,tsx,mdx}',
    './src/theme/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        hindSiliguri: ['var(--font-hindSiliguri)'],
      },
      colors: {
        // Black and white theme
        primary: '#f97316',
        primaryDark: '#1a1a1a',
        accent: '#404040',
      },
    },
  },
  plugins: [],
};

