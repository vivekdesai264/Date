export interface ColorToken {
  name: string;
  cssVar: string;
  tailwindClass: string;
  hex: string;
  category: 'Brand' | 'Neutrals' | 'Accents';
}

export const COLOR_TOKENS: ColorToken[] = [
  // Brand
  {
    name: 'Midnight Indigo',
    cssVar: '--color-midnight-indigo',
    tailwindClass: 'bg-midnight-indigo',
    hex: '#2E305F',
    category: 'Brand',
  },
  {
    name: 'Deep Indigo',
    cssVar: '--color-deep-indigo',
    tailwindClass: 'bg-deep-indigo',
    hex: '#46489B',
    category: 'Brand',
  },
  {
    name: 'Signature Violet',
    cssVar: '--color-signature-violet',
    tailwindClass: 'bg-signature-violet',
    hex: '#6463D7',
    category: 'Brand',
  },
  {
    name: 'Bright Indigo',
    cssVar: '--color-bright-indigo',
    tailwindClass: 'bg-bright-indigo',
    hex: '#6366F1',
    category: 'Brand',
  },
  {
    name: 'Soft Periwinkle',
    cssVar: '--color-soft-periwinkle',
    tailwindClass: 'bg-soft-periwinkle',
    hex: '#8D8FF8',
    category: 'Brand',
  },
  {
    name: 'Light Periwinkle',
    cssVar: '--color-light-periwinkle',
    tailwindClass: 'bg-light-periwinkle',
    hex: '#BDBEFF',
    category: 'Brand',
  },
  {
    name: 'Pale Lavender',
    cssVar: '--color-pale-lavender',
    tailwindClass: 'bg-pale-lavender',
    hex: '#D6D6FF',
    category: 'Brand',
  },
  {
    name: 'Lavender Mist',
    cssVar: '--color-lavender-mist',
    tailwindClass: 'bg-lavender-mist',
    hex: '#EEEEFF',
    category: 'Brand',
  },

  // Neutrals
  {
    name: 'Ink',
    cssVar: '--color-ink',
    tailwindClass: 'bg-ink',
    hex: '#040515',
    category: 'Neutrals',
  },
  {
    name: 'Charcoal',
    cssVar: '--color-charcoal',
    tailwindClass: 'bg-charcoal',
    hex: '#2D313E',
    category: 'Neutrals',
  },
  {
    name: 'Slate',
    cssVar: '--color-slate',
    tailwindClass: 'bg-slate',
    hex: '#545A67',
    category: 'Neutrals',
  },
  {
    name: 'Muted',
    cssVar: '--color-muted',
    tailwindClass: 'bg-muted',
    hex: '#7C8493',
    category: 'Neutrals',
  },
  {
    name: 'White',
    cssVar: '--color-white',
    tailwindClass: 'bg-white',
    hex: '#FFFFFF',
    category: 'Neutrals',
  },
  {
    name: 'Canvas',
    cssVar: '--color-canvas',
    tailwindClass: 'bg-canvas',
    hex: '#F7F8FC',
    category: 'Neutrals',
  },
  {
    name: 'Surface',
    cssVar: '--color-surface',
    tailwindClass: 'bg-surface',
    hex: '#EEF0F7',
    category: 'Neutrals',
  },
  {
    name: 'Border',
    cssVar: '--color-border',
    tailwindClass: 'bg-border',
    hex: '#E2E5EF',
    category: 'Neutrals',
  },
  {
    name: 'Soft Border',
    cssVar: '--color-soft-border',
    tailwindClass: 'bg-soft-border',
    hex: '#C9CDDA',
    category: 'Neutrals',
  },

  // Accents
  {
    name: 'Violet',
    cssVar: '--color-violet',
    tailwindClass: 'bg-violet',
    hex: '#875CE9',
    category: 'Accents',
  },
  {
    name: 'Indigo',
    cssVar: '--color-indigo',
    tailwindClass: 'bg-indigo',
    hex: '#6366F1',
    category: 'Accents',
  },
  {
    name: 'Periwinkle',
    cssVar: '--color-periwinkle',
    tailwindClass: 'bg-periwinkle',
    hex: '#8D9FF8',
    category: 'Accents',
  },
  {
    name: 'Aqua',
    cssVar: '--color-aqua',
    tailwindClass: 'bg-aqua',
    hex: '#55C9D8',
    category: 'Accents',
  },
  {
    name: 'Orchid',
    cssVar: '--color-orchid',
    tailwindClass: 'bg-orchid',
    hex: '#DCA4E8',
    category: 'Accents',
  },
];

export const TYPOGRAPHY_SAMPLES = [
  { label: 'Display / H1', sizeClass: 'text-4xl', weightClass: 'font-bold', weightLabel: 'Bold (700)' },
  { label: 'Heading / H2', sizeClass: 'text-2xl', weightClass: 'font-bold', weightLabel: 'Bold (700)' },
  { label: 'Subheading / H3', sizeClass: 'text-lg', weightClass: 'font-bold', weightLabel: 'Bold (700)' },
  { label: 'Body Regular', sizeClass: 'text-base', weightClass: 'font-normal', weightLabel: 'Regular (400)' },
  { label: 'Body Bold', sizeClass: 'text-base', weightClass: 'font-bold', weightLabel: 'Bold (700)' },
  { label: 'Secondary / Caption', sizeClass: 'text-sm', weightClass: 'font-normal', weightLabel: 'Regular (400)' },
] as const;
