import { createTheme } from '@mui/material/styles'
import { palette } from './palette'
import { typography, monoFontFamily } from './typography'

export const theme = createTheme({
  palette,
  typography,
  shape: {
    borderRadius: 4,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        code: { fontFamily: monoFontFamily },
        pre: { fontFamily: monoFontFamily },
      },
    },
    MuiAppBar: {
      defaultProps: { color: 'primary', elevation: 0 },
      styleOverrides: {
        root: { borderBottom: '1px solid', borderColor: palette.divider as string },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        outlined: { borderColor: palette.divider as string },
      },
    },
  },
})

export { bnyColors } from './palette'
export { monoFontFamily }
