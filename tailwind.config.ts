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
        canvas: '#020228',
        surface: '#0a192f',
        civilian: {
          DEFAULT: '#10b981',
          accent: '#06b6d4',
        },
        imposter: {
          DEFAULT: '#f43f5e',
          accent: '#f59e0b',
        },
      },
      fontFamily: {
        sans: sansStack,
        display: sansStack,
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        glowCivilian: '0 0 32px -8px rgba(16, 185, 129, 0.45)',
        glowImposter: '0 0 32px -8px rgba(244, 63, 94, 0.45)',
        glowCyan: '0 0 32px -8px rgba(6, 182, 212, 0.4)',
      },
    },
  },
  plugins: [],
};

export default config;
