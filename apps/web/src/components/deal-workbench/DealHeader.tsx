import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Divider from '@mui/material/Divider'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import type { Deal } from '@/api/client'

import { SEGMENT_COLOR, STATUS_COLOR, formatAum } from './shared'

export function DealHeader({ deal }: { deal: Deal }) {
  return (
    <Paper variant="outlined" sx={{ p: 3, mb: 3 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }}>
        <Box sx={{ flex: '0 0 auto', minWidth: 280 }}>
          <Stack direction="row" spacing={1} sx={{ mb: 1 }} useFlexGap flexWrap="wrap">
            <Chip
              label={deal.segment}
              size="small"
              color={SEGMENT_COLOR[deal.segment]}
              variant="outlined"
            />
            <Chip
              label={deal.status}
              size="small"
              color={STATUS_COLOR[deal.status]}
              variant="outlined"
            />
            <Typography variant="caption" sx={{ fontFamily: 'monospace', alignSelf: 'center' }}>
              {deal.id}
            </Typography>
          </Stack>
          <Typography variant="h2" sx={{ lineHeight: 1.05, mb: 0.5 }}>
            {deal.client}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {deal.deal_type} · led by{' '}
            <Box component="span" sx={{ fontFamily: 'monospace' }}>
              {deal.lead}
            </Box>
          </Typography>
        </Box>

        <Divider orientation="vertical" flexItem sx={{ display: { xs: 'none', md: 'block' } }} />

        <Stack direction="row" spacing={4} sx={{ flex: 1, flexWrap: 'wrap', gap: 3 }} useFlexGap>
          <Stat label="AUM" value={formatAum(deal.aum_usd_m)} sub="expected" />
          <Stat label="Products" value={deal.products.toString()} sub="service lines" />
          <Stat label="Activities" value={deal.activities.toString()} sub="fee lines" />
          <Stat label="Ops FTE" value={deal.ftes.toString()} sub="allocated" />
        </Stack>
      </Stack>
    </Paper>
  )
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Box>
      <Typography
        variant="caption"
        sx={{
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          fontSize: '0.7rem',
          color: 'text.secondary',
          display: 'block',
        }}
      >
        {label}
      </Typography>
      <Typography variant="h3" sx={{ lineHeight: 1, mt: 0.25 }}>
        {value}
      </Typography>
      {sub && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
          {sub}
        </Typography>
      )}
    </Box>
  )
}
