import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import { Link } from '@tanstack/react-router'

const SURFACES = [
  { to: '/nav-oversight', title: 'NAV Oversight', desc: 'Daily NAV oversight, exception queue, override approval. Spec §4 Surface 1.' },
  { to: '/fv-workbench', title: 'FV Workbench', desc: 'Pricing, sensitivities, comparables, history, audit. Spec §4 Surface 2.' },
  { to: '/ddq-author', title: 'DDQ Author', desc: 'Split-pane drafting with citation grounding. Spec §4 Surface 3.' },
  { to: '/model-studio', title: 'Model Studio', desc: 'Registry, training, drift, lineage. Spec §4 Surface 4.' },
] as const

export function HomePage() {
  return (
    <Box>
      <Typography variant="h1" gutterBottom>Equinox</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 720 }}>
        BNY Pricing Analytics &amp; DDQ Platform. Four operator surfaces over an ACE-orchestrated,
        S3-native, OSS stack. See spec §0 (TL;DR) and §10 (phased build plan).
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 3,
        }}
      >
        {SURFACES.map((s) => (
          <Card key={s.to} variant="outlined" sx={{ height: '100%' }}>
            <CardActionArea component={Link} to={s.to} sx={{ height: '100%' }}>
              <CardContent>
                <Typography variant="h4" gutterBottom>{s.title}</Typography>
                <Typography variant="body2" color="text.secondary">{s.desc}</Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Box>
  )
}
