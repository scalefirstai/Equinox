import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { api } from '@/api/client'

const SURFACES = [
  {
    to: '/active-deals' as const,
    title: 'Active Deals',
    desc: 'Pipeline overview + filterable deal list. Click through to the Deal Workbench for per-deal pricing analysis.',
  },
  {
    to: '/ddq-author' as const,
    title: 'DDQ Author',
    desc: 'Centerpiece (spec v3 §5 Surface 1). Hybrid retrieval + LLM drafting with citation enforcement + SME review.',
    primary: true,
  },
  {
    to: '/cost-to-serve' as const,
    title: 'Cost-to-Serve Studio',
    desc: 'Service-line owners maintain unit costs (spec v3 §5 Surface 3). Freshness dashboards.',
  },
]

export function HomePage() {
  const health = useQuery({
    queryKey: ['ready'],
    queryFn: () => api.ready(),
    refetchInterval: 30_000,
  })

  return (
    <Box>
      <Typography variant="h1" gutterBottom>
        Equinox
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 760 }}>
        BNY RFP Response &amp; Initial-Quote Pricing Platform. AI co-pilot for the RFP response
        process — DDQ-first, with initial-quote pricing as a supporting capability. See spec v3 §0.
      </Typography>

      <Box sx={{ mb: 4, maxWidth: 760 }}>
        {health.isLoading && (
          <Alert severity="info" variant="outlined">
            Connecting to <code>rfp-ddq-svc</code> via <code>/api</code>…
          </Alert>
        )}
        {health.isError && (
          <Alert severity="error" variant="outlined">
            Cannot reach <code>rfp-ddq-svc</code> on <code>/api</code>. Start the service:{' '}
            <code>cd services/rfp-ddq-svc &amp;&amp; uv run uvicorn rfp_ddq_svc.main:app --reload</code>
          </Alert>
        )}
        {health.data && (
          <Alert severity="success" variant="outlined">
            <Stack direction="row" spacing={2} alignItems="center" useFlexGap flexWrap="wrap">
              <span>
                <strong>{health.data.service}</strong> v{health.data.version} — {health.data.db}
              </span>
              <Chip label="walking-skeleton" size="small" color="primary" variant="outlined" />
            </Stack>
          </Alert>
        )}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          gap: 3,
        }}
      >
        {SURFACES.map((s) => (
          <Card key={s.to} variant="outlined" sx={{ height: '100%' }}>
            <CardActionArea component={Link} to={s.to} sx={{ height: '100%' }}>
              <CardContent>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="baseline"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="h4">{s.title}</Typography>
                  {'primary' in s && s.primary && (
                    <Chip label="centerpiece" size="small" color="primary" />
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  {s.desc}
                </Typography>
              </CardContent>
            </CardActionArea>
          </Card>
        ))}
      </Box>
    </Box>
  )
}
