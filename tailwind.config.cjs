/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        aegis: {
          bg: '#071411',
          panel: '#0d1f1b',
          panelSoft: '#112a24',
          border: '#1f473e',
          glow: '#3ee090',
          text: '#dbffe8',
          muted: '#87bda5',
          safe: '#39d98a',
          suspicious: '#f6c04f',
          ransomware: '#f06d6d'
        }
      },
      boxShadow: {
        card: '0 10px 30px -18px rgba(62, 224, 144, 0.45)',
        subtle: '0 0 0 1px rgba(62, 224, 144, 0.15), 0 8px 24px -20px rgba(62, 224, 144, 0.55)'
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Fira Code"', 'monospace']
      },
      backgroundImage: {
        mesh:
          'radial-gradient(circle at 20% 15%, rgba(62,224,144,0.18), transparent 34%), radial-gradient(circle at 80% 0%, rgba(66,196,255,0.12), transparent 30%), linear-gradient(180deg, #071411 0%, #050f0d 100%)'
      }
    }
  },
  plugins: []
};
