// BNY typography. Avenir Next is the primary brand face.
// Tracked in spec §11 row 9 — Avenir Next licensing for production web embedding
// is OPEN. This config falls back gracefully on machines without the font.

import type { TypographyOptions } from '@mui/material/styles/createTypography'

const avenirNext = [
  '"Avenir Next"',
  '"Avenir"',
  '"Segoe UI"',
  'system-ui',
  '-apple-system',
  'BlinkMacSystemFont',
  'Roboto',
  '"Helvetica Neue"',
  'Arial',
  'sans-serif',
].join(', ')

const jetbrainsMono = [
  '"JetBrains Mono"',
  '"Fira Code"',
  '"SF Mono"',
  'Menlo',
  'Consolas',
  'monospace',
].join(', ')

export const typography: TypographyOptions = {
  fontFamily: avenirNext,
  fontSize: 14,
  fontWeightRegular: 400,
  fontWeightMedium: 500,
  fontWeightBold: 600,
  h1: { fontFamily: avenirNext, fontWeight: 600, fontSize: '2.25rem', letterSpacing: '-0.01em' },
  h2: { fontFamily: avenirNext, fontWeight: 600, fontSize: '1.75rem', letterSpacing: '-0.01em' },
  h3: { fontFamily: avenirNext, fontWeight: 600, fontSize: '1.375rem' },
  h4: { fontFamily: avenirNext, fontWeight: 600, fontSize: '1.125rem' },
  h5: { fontFamily: avenirNext, fontWeight: 500, fontSize: '1rem' },
  h6: { fontFamily: avenirNext, fontWeight: 500, fontSize: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.05em' },
  body1: { fontFamily: avenirNext, fontSize: '0.9375rem' },
  body2: { fontFamily: avenirNext, fontSize: '0.875rem' },
  button: { fontFamily: avenirNext, fontWeight: 500, textTransform: 'none', letterSpacing: 0 },
  caption: { fontFamily: avenirNext, fontSize: '0.75rem' },
  overline: { fontFamily: avenirNext, fontSize: '0.6875rem', textTransform: 'uppercase', letterSpacing: '0.08em' },
}

export const monoFontFamily = jetbrainsMono
