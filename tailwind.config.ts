import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Be Vietnam Pro"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      colors: {
        canvas: '#f6f8fb',
        ink: '#0f172a',
        physics: {
          50: '#eff6ff',
          100: '#dbeafe',
          600: '#1d4ed8',
          700: '#1e40af'
        },
        chemistry: {
          50: '#fff7ed',
          100: '#ffedd5',
          600: '#c2410c',
          700: '#9a3412'
        },
        biology: {
          50: '#ecfdf5',
          100: '#d1fae5',
          600: '#047857',
          700: '#065f46'
        }
      }
    }
  },
  plugins: []
} satisfies Config;
