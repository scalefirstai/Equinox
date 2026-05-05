import type { CSSProperties } from 'react'
import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { Link, Outlet } from '@tanstack/react-router'

const linkStyle: CSSProperties = {
  padding: '14px 16px',
  color: 'inherit',
  textDecoration: 'none',
  fontFamily: 'inherit',
  fontWeight: 500,
  fontSize: '0.875rem',
  borderBottom: '2px solid transparent',
}

const activeLinkStyle: CSSProperties = {
  borderBottom: '2px solid currentColor',
}

export function RootLayout() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h5" sx={{ mr: 4, fontWeight: 600 }}>
            Equinox
          </Typography>
          <Box component="nav" sx={{ display: 'flex', gap: 0.5, flexGrow: 1 }}>
            <Link to="/" style={linkStyle} activeProps={{ style: activeLinkStyle }}>Overview</Link>
            <Link to="/nav-oversight" style={linkStyle} activeProps={{ style: activeLinkStyle }}>NAV Oversight</Link>
            <Link to="/fv-workbench" style={linkStyle} activeProps={{ style: activeLinkStyle }}>FV Workbench</Link>
            <Link to="/ddq-author" style={linkStyle} activeProps={{ style: activeLinkStyle }}>DDQ Author</Link>
            <Link to="/model-studio" style={linkStyle} activeProps={{ style: activeLinkStyle }}>Model Studio</Link>
          </Box>
          <Typography variant="body2" sx={{ opacity: 0.85 }}>
            BNY Pricing Analytics &amp; DDQ
          </Typography>
        </Toolbar>
      </AppBar>
      <Container maxWidth="xl" sx={{ flexGrow: 1, py: 4 }}>
        <Outlet />
      </Container>
    </Box>
  )
}
