/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: '#7de5fb',
        secondary: '#5bb8d4',
        accent: '#4ea8c7',
        background: '#0a0a0a',
        surface: '#1a1a1a',
        card: '#2a2a2a',
        textPrimary: '#ffffff',
        textSecondary: '#b0b0b0',
        textMuted: '#808080',
        border: '#333333',
        error: '#ff4444',
        success: '#00c851',
        warning: '#ffbb33',
      },
    },
  },
  plugins: [],
}

