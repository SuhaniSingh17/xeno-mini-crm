export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f4ff',
          100: '#dce6fd',
          200: '#bacefb',
          400: '#6b9ef8',
          500: '#4178f5',
          600: '#2a5de0',
          700: '#1e47c5',
          800: '#1a3a9e',
          900: '#162f7d',
        },
        ink: {
          50: '#f8f8f6',
          100: '#efede9',
          200: '#dedad4',
          400: '#b0aa9f',
          600: '#7a7267',
          800: '#3d3830',
          900: '#1e1b16',
        }
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '8px',
        lg: '12px',
        xl: '16px',
      }
    },
  },
  plugins: [],
}
