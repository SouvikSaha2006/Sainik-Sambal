/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        alabaster: '#F9F8F4',
        regimental: '#1B241E',
        linen: '#EFECE5',
        brass: {
          DEFAULT: '#9A7B3E',
          hover: '#7F632F',
        },
        slate: {
          military: '#3D483F',
        },
        border: {
          institutional: '#D8D5CC',
        },
        safety: '#8B2E24',
      },
      fontFamily: {
        serif: ['"Instrument Serif"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
