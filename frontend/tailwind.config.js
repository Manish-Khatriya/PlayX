/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        playx: {
          primary: '#7C2AE8',
          pink: '#E000C8',
          blue: '#286BFF',
          secondary: '#286BFF',
          deep: '#5B18C8',
          dark: '#0B0714',
          ice: '#F6EFEE',
          soft: '#EFE6E8',
          pale: '#B19CAA',
          white: '#FFFFFF',
          card: '#FFFFFF',
          border: '#E6D9EA',
          text: '#0D0A13',
          muted: '#6B5F6B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 18px -4px rgba(13, 10, 19, 0.06), 0 1px 4px rgba(124, 42, 232, 0.06)',
        'card-hover': '-6px 14px 28px -6px rgba(224, 0, 200, 0.20), 6px 14px 28px -6px rgba(40, 107, 255, 0.20)',
        nav: '0 2px 12px rgba(13, 10, 19, 0.05)',
        soft: '-4px 8px 24px rgba(224, 0, 200, 0.25), 4px 8px 24px rgba(40, 107, 255, 0.25)',
      },
      backgroundImage: {
        'playx-hero': 'linear-gradient(115deg, #FBF8F8 0%, #F4ECEE 55%, #E8DCE5 100%)',
        'playx-subtle': 'linear-gradient(135deg, #FFFFFF 0%, #F6EFEE 65%, #EFE6E8 100%)',
        'playx-auth': 'linear-gradient(120deg, #FDF2FC 0%, #F6EFEE 50%, #EEF3FF 100%)',
        'playx-gradient': 'linear-gradient(95deg, #E000C8 0%, #7C2AE8 50%, #286BFF 100%)',
        'playx-dark-purple': 'linear-gradient(115deg, #0B0714 0%, #2B0B4E 42%, #7C2AE8 76%, #286BFF 100%)',
      },
    },
  },
  plugins: [],
};
