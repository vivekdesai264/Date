import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',

      /* Brand */
      'midnight-indigo': 'var(--color-midnight-indigo)',
      'deep-indigo': 'var(--color-deep-indigo)',
      'signature-violet': 'var(--color-signature-violet)',
      'bright-indigo': 'var(--color-bright-indigo)',
      'soft-periwinkle': 'var(--color-soft-periwinkle)',
      'light-periwinkle': 'var(--color-light-periwinkle)',
      'pale-lavender': 'var(--color-pale-lavender)',
      'lavender-mist': 'var(--color-lavender-mist)',

      /* Neutrals */
      ink: 'var(--color-ink)',
      charcoal: 'var(--color-charcoal)',
      slate: 'var(--color-slate)',
      muted: 'var(--color-muted)',
      white: 'var(--color-white)',
      canvas: 'var(--color-canvas)',
      surface: 'var(--color-surface)',
      border: 'var(--color-border)',
      'soft-border': 'var(--color-soft-border)',

      /* Accents */
      violet: 'var(--color-violet)',
      indigo: 'var(--color-indigo)',
      periwinkle: 'var(--color-periwinkle)',
      aqua: 'var(--color-aqua)',
      orchid: 'var(--color-orchid)',
    },
    fontFamily: {
      sans: ['Helvetica', 'Helvetica Neue', 'Arial', 'sans-serif'],
    },
    fontWeight: {
      normal: '400',
      bold: '700',
    },
    extend: {},
  },
  plugins: [],
};

export default config;
