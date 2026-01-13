import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./src/app/**/*.{js,ts,jsx,tsx}', './src/components/**/*.{js,ts,jsx,tsx}', './src/lib/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0d1117',
        panel: '#111826',
        accent: '#6ee7b7',
        accent2: '#22d3ee',
      },
      boxShadow: {
        panel: '0 20px 50px rgba(0,0,0,0.35)',
      },
    },
  },
  plugins: [],
}

export default config
