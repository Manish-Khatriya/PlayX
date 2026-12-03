/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        playx: {
          primary: '#6C2BD9',
          secondary: '#8B5CF6',
          deep: '#4C1D95',
          dark: '#0D0A13',
          ice: '#F6EFEE',
          soft: '#EFE6E8',
          pale: '#B19CAA',
          white: '#FFFFFF',
          card: '#FFFFFF',
          border: '#E1D6DA',
          text: '#0D0A13',
          muted: '#6B5F6B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 18px -4px rgba(13, 10, 19, 0.06), 0 1px 4px rgba(108, 43, 217, 0.04)',
        'card-hover': '0 14px 30px -6px rgba(108, 43, 217, 0.16), 0 4px 12px -2px rgba(13, 10, 19, 0.06)',
        nav: '0 2px 12px rgba(13, 10, 19, 0.05)',
        soft: '0 8px 24px rgba(108, 43, 217, 0.22)',
      },
      backgroundImage: {
        'playx-hero': 'linear-gradient(115deg, #FBF8F8 0%, #F4ECEE 55%, #E8DCE5 100%)',
        'playx-subtle': 'linear-gradient(135deg, #FFFFFF 0%, #F6EFEE 65%, #EFE6E8 100%)',
        'playx-auth': 'linear-gradient(145deg, #F6EFEE 0%, #EAE0E6 55%, #D7C5DB 100%)',
        'playx-dark-purple': 'linear-gradient(125deg, #0D0A13 0%, #1C1033 55%, #6C2BD9 100%)',
      },
    },
  },
  plugins: [],
};
