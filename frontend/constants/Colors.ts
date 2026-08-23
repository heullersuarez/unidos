// Keep primary, refresh dark palette to a lighter, high-contrast neo-dark
const primaryColor = '#7de5fb';
const backgroundColor = '#1a2027'; // lighter dark background for higher readability
const surfaceColor = '#232b35'; // surfaces a step lighter
const cardColor = '#2b3542'; // cards brighter for separation

export default {
  primary: primaryColor,
  secondary: '#5bb8d4',
  accent: '#4ea8c7',
  background: backgroundColor,
  surface: surfaceColor,
  card: cardColor,
  text: '#ffffff',
  textSecondary: '#D0D6DC', // lighter secondary text
  textMuted: '#A7B1BA',
  border: '#4a5562',
  error: '#ff4444',
  success: '#00c851',
  warning: '#ffbb33',
  info: primaryColor,
  
  light: {
    text: '#ffffff',
    background: backgroundColor,
    tint: primaryColor,
    tabIconDefault: '#666666',
    tabIconSelected: primaryColor,
  },
  dark: {
    text: '#ffffff',
    background: backgroundColor,
    tint: primaryColor,
    tabIconDefault: '#666666',
    tabIconSelected: primaryColor,
  },
};
