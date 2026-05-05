import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'
import { useQuery } from '@tanstack/react-query'

import { api } from '@/api/client'

import { complexityColor } from './shared'

const DIMENSIONS: Array<{ key: keyof DimensionMap; label: string }> = [
  { key: 'instrument', label: 'Instrument coverage' },
  { key: 'valuation', label: 'Valuation (L1/L2/L3)' },
  { key: 'regulatory', label: 'Regulatory load' },
  { key: 'operational', label: 'Operational density' },
  { key: 'data_interface', label: 'Data interfaces' },
  { key: 'change_velocity', label: 'Change velocity' },
]

type DimensionMap = {
  instrument: number
  valuation: number
  regulatory: number
  operational: number
  data_interface: number
  change_velocity: number
}

export function ComplexityPanel({ dealId }: { dealId: string }) {
  const theme = useTheme()
  const cQ = useQuery({ queryKey: ['complexity', dealId], queryFn: () => api.complexity(dealId) })

  const compositeColor = (v: number) =>
    v > 70 ? 'error.dark' : v > 50 ? 'warning.dark' : 'success.dark'

  const blurb = (composite: number) =>
    composite > 70
      ? 'High composite complexity. Expect cost-to-serve variance ±18% versus the BBDI median. Recommend senior pricing officer review and L3 valuation desk sign-off before issue.'
      : composite > 50
        ? 'Moderate complexity. Pricing model confidence is high; the band is ±9% around the recommendation. Standard approval path applies.'
        : 'Low-complexity mandate. Standard pricing playbook applies. Ramp risk is the dominant driver of margin variance.'

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="overline" color="primary">
            § 02
          </Typography>
          <Typography variant="h4">Complexity decomposition</Typography>
          <Typography variant="caption" color="text.secondary">
            six orthogonal sub-scores · weighted from realised cost variance
          </Typography>
        </Box>
        {cQ.data && (
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="caption" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.08em' }} color="text.secondary">
              Composite
            </Typography>
            <Typography variant="h2" sx={{ lineHeight: 1, color: compositeColor(cQ.data.composite) }}>
              {cQ.data.composite}
            </Typography>
          </Box>
        )}
      </Stack>

      {cQ.isLoading && <CircularProgress size={20} />}
      {cQ.isError && (
        <Alert severity="error">Failed to load complexity: {(cQ.error as Error).message}</Alert>
      )}

      {cQ.data && (
        <>
          <Stack spacing={1.5}>
            {DIMENSIONS.map((d) => {
              const v = cQ.data[d.key] as number
              const color = complexityColor(v, theme.palette)
              return (
                <Box key={d.key}>
                  <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.5 }}>
                    <Typography variant="body2">{d.label}</Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600, color }}>
                      {v}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={v}
                    sx={{
                      height: 8,
                      backgroundColor: 'grey.200',
                      '& .MuiLinearProgress-bar': { backgroundColor: color },
                    }}
                  />
                </Box>
              )
            })}
          </Stack>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ mt: 2.5, pt: 2, borderTop: 1, borderColor: 'divider', fontStyle: 'italic' }}
          >
            {blurb(cQ.data.composite)}
          </Typography>
        </>
      )}
    </Paper>
  )
}
