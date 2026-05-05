import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/client'

export function ReferencePanel({ currentBps }: { currentBps: number }) {
  const refQ = useQuery({ queryKey: ['reference-deals'], queryFn: () => api.referenceDeals() })

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Box sx={{ mb: 2 }}>
        <Typography variant="overline" color="primary">
          § 04
        </Typography>
        <Typography variant="h4">Closest reference deals</Typography>
        <Typography variant="caption" color="text.secondary">
          top-K nearest in canonical-deal-object embedding space
        </Typography>
      </Box>

      {refQ.isLoading && <CircularProgress size={20} />}
      {refQ.isError && (
        <Alert severity="error">Failed to load references: {(refQ.error as Error).message}</Alert>
      )}

      {refQ.data && (
        <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
          {refQ.data.map((r) => (
            <Box
              key={r.id}
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '110px 1fr 80px 1fr 90px 80px' },
                gap: 2,
                py: 1.5,
                alignItems: 'center',
              }}
            >
              <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                {r.id}
              </Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {r.client}
              </Typography>
              <Box>
                <Chip
                  label={r.won ? 'Won' : 'Lost'}
                  size="small"
                  color={r.won ? 'success' : 'error'}
                  variant="outlined"
                />
              </Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <LinearProgress
                  variant="determinate"
                  value={r.similarity * 100}
                  sx={{ flex: 1, height: 6, backgroundColor: 'grey.200' }}
                />
                <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                  {(r.similarity * 100).toFixed(0)}%
                </Typography>
              </Stack>
              <Typography
                variant="body2"
                align="right"
                sx={{
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  color: r.final_bps > currentBps ? 'success.dark' : 'error.dark',
                }}
              >
                {r.final_bps.toFixed(1)}{' '}
                <Box component="span" sx={{ fontWeight: 400, color: 'text.secondary' }}>
                  bps
                </Box>
              </Typography>
              <Typography variant="caption" align="right" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
                cx {r.complexity} · {r.ftes} fte
              </Typography>
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  )
}
