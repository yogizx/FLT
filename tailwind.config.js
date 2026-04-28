/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    screens: {
      'xs':  '375px',  // small phones (iPhone SE, Galaxy A)
      'sm':  '640px',
      'md':  '768px',
      'lg':  '1024px',
      'xl':  '1280px',
      '2xl': '1536px',
    },
    extend: {
      colors: {
        primary: {
          50:  '#f0f4ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        brand: {
          light:  '#f8faff',
          accent: '#4f46e5',
          dark:   '#1a237e',
        },
      },
      borderRadius: {
        sm:      '0.25rem',
        DEFAULT: '0.375rem',
        md:      '0.5rem',
        lg:      '0.75rem',
        xl:      '0.875rem',
        '2xl':   '1rem',
        '3xl':   '1.25rem',
        '4xl':   '1.5rem',
        '5xl':   '2rem',
        '6xl':   '2.5rem',
        '7xl':   '3rem',
        full:    '9999px',
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
      },
      height: {
        18: '4.5rem',
      },
      minHeight: {
        18: '4.5rem',
      },
      spacing: {
        18: '4.5rem',
      },
    },
  },
  plugins: [],
}
