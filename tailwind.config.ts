import type { Config } from 'tailwindcss';

const sansStack = [
  'Roboto',
  'system-ui',
  '-apple-system',
  'BlinkMacSystemFont',
  '"Segoe UI"',
  '"Helvetica Neue"',
  'Arial',
  'sans-serif',
];

const config: Config = {
  content: [
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/hooks/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: '#0F051E',
        surface: '#1B0A36',
        civilian: {
          DEFAULT: '#10b981',
          accent: '#22d3ee',
        },
        imposter: {
          DEFAULT: '#d946ef',
          accent: '#a855f7',
        },
      },
      fontFamily: {
        sans: sansStack,
        display: sansStack,
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        glowCivilian: '0 0 32px -8px rgba(34, 211, 238, 0.45)',
        glowImposter: '0 0 34px -6px rgba(192, 132, 252, 0.55)',
        glowCyan: '0 0 32px -8px rgba(168, 85, 247, 0.48)',
      },
    },
  },
  plugins: [],
};

export default config;
