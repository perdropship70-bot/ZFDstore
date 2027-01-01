/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FDF8F2',
        charcoal: '#1F1B16',
        ink: '#3D362E',
        primary: {
          50: '#FFF7ED',
          100: '#FFEDD5',
          200: '#FED7AA',
          300: '#FDBA74',
          400: '#FB923C',
          500: '#F97316',
          600: '#EA580C',
          700: '#C2410C',
          800: '#9A3412',
          900: '#7C2D12',
        },
        forest: {
          50: '#F0F7F2',
          100: '#DCEEE2',
          200: '#B9DDC6',
          400: '#4E9A68',
          500: '#357A4E',
          600: '#27603D',
          700: '#1E4A30',
          800: '#173825',
          900: '#122A1C',
        },
      },
      boxShadow: {
        card: '0 4px 24px -6px rgba(31, 27, 22, 0.12)',
        'card-hover': '0 20px 44px -12px rgba(249, 115, 22, 0.28)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(24px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22, 1, 0.36, 1) both',
      },
    },
  },
  plugins: [],
};
