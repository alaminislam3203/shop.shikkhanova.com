/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/context/**/*.{js,ts,jsx,tsx,mdx}',
    './src/theme/**/*.{js,ts,jsx,tsx,mdx}',
    './src/admin/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-liAdorNoirrit)', 'sans-serif'],
        liAdorNoirrit: ['var(--font-liAdorNoirrit)', 'sans-serif'],
        hindSiliguri: ['var(--font-liAdorNoirrit)', 'sans-serif'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      colors: {
        // Storefront & shared theme tokens (Shikkha Nova Academic Deep Navy + Crimson)
        primary: {
          DEFAULT: 'hsl(var(--primary) / <alpha-value>)',
          foreground: 'hsl(var(--primary-foreground) / <alpha-value>)',
        },
        primaryDark: '#0A1E3C',
        brand: {
          50: '#EEF4FA',
          100: '#D4E4F4',
          200: '#A9C9E8',
          300: '#70A3D6',
          400: '#3C7AC0',
          500: '#205BA3',
          600: '#1B4996',
          700: '#0F2C59',
          800: '#0A1E3C',
          900: '#061224',
          950: '#030A14',
        },
        nova: {
          50: '#FDF2F3',
          100: '#FCE4E6',
          200: '#F9CCD1',
          300: '#F4A3AC',
          400: '#ED6F7F',
          500: '#D32F2F',
          600: '#C8102E',
          700: '#A50D26',
          800: '#890E23',
          900: '#751023',
          950: '#410510',
        },
        slogan: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          300: '#93C5FD',
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
          700: '#1D4ED8',
          800: '#1E40AF',
          900: '#1E3A8A',
          950: '#172554',
        },
        bkash: '#E2136E',
        nagad: '#F7941D',
        accent: {
          DEFAULT: 'hsl(var(--accent) / <alpha-value>)',
          foreground: 'hsl(var(--accent-foreground) / <alpha-value>)',
        },
        // Admin panel semantic tokens
        bg50: 'hsl(var(--bg50))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
        },
        nexus: {
          primary: 'var(--nexus-primary, #0F2C59)',
          secondary: 'var(--nexus-secondary, #0d6efd)',
          blue: '#4896FE',
          teal: '#16C8C7',
        },
      },
      boxShadow: {
        brand: '0 10px 25px -5px rgba(15, 44, 89, 0.25), 0 8px 10px -6px rgba(15, 44, 89, 0.1)',
        nova: '0 10px 25px -5px rgba(200, 16, 46, 0.35), 0 8px 10px -6px rgba(200, 16, 46, 0.2)',
        premium: '0 18px 38px -12px rgba(10, 30, 60, 0.12), 0 0 1px 1px rgba(10, 30, 60, 0.06)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'caret-blink': {
          '0%,70%,100%': { opacity: '1' },
          '20%,50%': { opacity: '0' },
        },
        'gradient-x': {
          '0%, 100%': {
            'background-size': '200% 200%',
            'background-position': 'left center',
          },
          '50%': {
            'background-size': '200% 200%',
            'background-position': 'right center',
          },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'caret-blink': 'caret-blink 1.25s ease-out infinite',
        'gradient-x': 'gradient-x 3s ease infinite',
      },
    },
  },
  plugins: [require('tailwindcss-animate')],
};
