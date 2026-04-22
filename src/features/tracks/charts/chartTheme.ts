export const chartPalette = {
  ink: '#172326',
  muted: '#526164',
  grid: '#d9e2df',
  teal: '#0f8b8d',
  green: '#1f8f4d',
  coral: '#d94a64',
  red: '#cf2e2e',
  amber: '#f4a261',
  slate: '#5c6f68',
};

export const platformColors: Record<string, string> = {
  Spotify: chartPalette.green,
  'Apple Music': chartPalette.coral,
  YouTube: chartPalette.red,
};

export const splitColors: Record<string, string> = {
  Composer: chartPalette.teal,
  Lyricist: chartPalette.coral,
  Arranger: chartPalette.amber,
};

export const baseChartStyle = {
  fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
  color: chartPalette.ink,
};
