import type { Config } from 'tailwindcss';
import forms from '@tailwindcss/forms';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        kovr: {
          plum: 'var(--kovr-plum)',
          graphite: 'var(--kovr-graphite)',
          steel: 'var(--kovr-steel)',
          cloud: 'var(--kovr-cloud)',
          ice: 'var(--kovr-ice)',
        },
      },
      fontFamily: {
        display: ['Barlow Condensed', 'sans-serif'],
        sans: ['Archivo', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 32px rgb(143 211 214 / 0.12)',
      },
    },
  },
  plugins: [forms],
} satisfies Config;
