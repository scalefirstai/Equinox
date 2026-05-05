// BNY brand palette.
// Source: https://www.bny.com/corporate/global/en.html
//   (extracted from /etc.clientlibs/bnymellon/clientlibs/bnym-commons/clientlib-web-refresh-theme.min.css, 2026-05-04)
// Tracked in spec §11 row 8 — DECIDED 2026-05-04. Authoritative brand-book hex
// values may differ slightly; treat this as the production-derived approximation
// pending brand-book confirmation.

import type { PaletteOptions } from '@mui/material/styles'

export const bnyColors = {
  // Primary navy family
  navy: '#00243D',
  navyDeep: '#001b2e',

  // Teal / aqua secondary family
  tealDark: '#05687F',
  tealMid: '#2D9BAD',
  tealLight: '#6ABDC6',
  tealPale: '#ace2e5',
  aquaPale: '#cff4f4',

  // Accent — purple / lavender
  purpleDeep: '#4f1459',
  lavenderPale: '#e8bbf2',
  lavenderWash: '#F4E2F8',

  // Accent — green
  forestDark: '#1c4429',
  mintPale: '#84eab7',

  // Neutrals
  black: '#000000',
  white: '#FFFFFF',
  gray900: '#58595b',
  gray700: '#808184',
  gray500: '#c4c5c6',
  gray300: '#dadadc',
  gray200: '#eaeaea',
  gray100: '#f4f4f4',
  gray050: '#eff5f6',
} as const

export const palette: PaletteOptions = {
  mode: 'light',
  primary: {
    main: bnyColors.navy,
    dark: bnyColors.navyDeep,
    light: bnyColors.tealDark,
    contrastText: bnyColors.white,
  },
  secondary: {
    main: bnyColors.tealDark,
    dark: bnyColors.navy,
    light: bnyColors.tealLight,
    contrastText: bnyColors.white,
  },
  success: {
    main: bnyColors.forestDark,
    light: bnyColors.mintPale,
    contrastText: bnyColors.white,
  },
  info: {
    main: bnyColors.tealMid,
    light: bnyColors.aquaPale,
    contrastText: bnyColors.white,
  },
  text: {
    primary: bnyColors.navy,
    secondary: bnyColors.gray900,
    disabled: bnyColors.gray500,
  },
  divider: bnyColors.gray300,
  background: {
    default: bnyColors.white,
    paper: bnyColors.white,
  },
  grey: {
    50: bnyColors.gray050,
    100: bnyColors.gray100,
    200: bnyColors.gray200,
    300: bnyColors.gray300,
    500: bnyColors.gray500,
    700: bnyColors.gray700,
    900: bnyColors.gray900,
  },
}
