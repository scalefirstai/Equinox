import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useNavigate } from '@tanstack/react-router'

import type { Deal } from '@/api/client'

import { SEGMENT_COLOR, formatAum } from './shared'

export function DealSelector({
  deals,
  selectedId,
}: {
  deals: Deal[]
  selectedId: string
}) {
  const navigate = useNavigate()

  return (
    <Box
      sx={{
        display: 'flex',
        gap: 1.5,
        overflowX: 'auto',
        pb: 1.5,
        mb: 2,
        '&::-webkit-scrollbar': { height: 6 },
        '&::-webkit-scrollbar-thumb': { backgroundColor: 'divider', borderRadius: 3 },
      }}
    >
      {deals.map((d) => {
        const selected = d.id === selectedId
        return (
          <Paper
            key={d.id}
            variant="outlined"
            onClick={() =>
              navigate({ to: '/deal-workbench/$dealId', params: { dealId: d.id } })
            }
            sx={{
              flex: '0 0 auto',
              minWidth: 240,
              p: 1.5,
              cursor: 'pointer',
              borderColor: selected ? 'primary.main' : 'divider',
              borderWidth: selected ? 2 : 1,
              backgroundColor: selected ? 'primary.main' : 'background.paper',
              color: selected ? 'primary.contrastText' : 'text.primary',
              transition: 'all 0.15s',
              '&:hover': {
                borderColor: 'primary.main',
                boxShadow: selected ? undefined : 1,
              },
            }}
          >
            <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ mb: 0.5 }}>
              <Typography variant="caption" sx={{ fontFamily: 'monospace', opacity: 0.75 }}>
                {d.id}
              </Typography>
              <Chip
                label={d.segment}
                size="small"
                color={selected ? 'default' : SEGMENT_COLOR[d.segment]}
                variant="outlined"
                sx={{
                  height: 18,
                  fontSize: '0.65rem',
                  borderColor: selected ? 'currentColor' : undefined,
                  color: selected ? 'inherit' : undefined,
                }}
              />
            </Stack>
            <Typography variant="subtitle1" sx={{ fontWeight: selected ? 600 : 500, lineHeight: 1.2 }}>
              {d.client}
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.75 }}>
              {formatAum(d.aum_usd_m)} · {d.ftes} FTE · {d.products} products
            </Typography>
          </Paper>
        )
      })}
    </Box>
  )
}
