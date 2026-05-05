import { useMemo, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Slider from '@mui/material/Slider'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'
import { useQuery } from '@tanstack/react-query'

import { api, type FeeLine } from '@/api/client'

import { FEE_TYPE_COLOR, discountTier, formatRate } from './shared'

export function FeeLedger({
  dealId,
  multiplier,
  onMultiplierChange,
}: {
  dealId: string
  multiplier: number
  onMultiplierChange: (v: number) => void
}) {
  const theme = useTheme()
  const linesQ = useQuery({
    queryKey: ['fee-lines', dealId],
    queryFn: () => api.feeLines(dealId),
  })

  const [productFilter, setProductFilter] = useState<string>('all')
  const [feeTypeFilter, setFeeTypeFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<'rev_share_pct' | 'fees_usd_k' | 'proposed_rate'>(
    'rev_share_pct',
  )

  const { products, feeTypes } = useMemo(() => {
    const lines = linesQ.data ?? []
    return {
      products: ['all', ...Array.from(new Set(lines.map((l) => l.product)))],
      feeTypes: ['all', ...Array.from(new Set(lines.map((l) => l.fee_type)))],
    }
  }, [linesQ.data])

  const filtered: FeeLine[] = useMemo(() => {
    if (!linesQ.data) return []
    return linesQ.data
      .filter((l) => productFilter === 'all' || l.product === productFilter)
      .filter((l) => feeTypeFilter === 'all' || l.fee_type === feeTypeFilter)
      .sort((a, b) => b[sortBy] - a[sortBy])
  }, [linesQ.data, productFilter, feeTypeFilter, sortBy])

  const totals = useMemo(() => {
    const fees = filtered.reduce((s, l) => s + l.fees_usd_k, 0) * multiplier
    const list = filtered.reduce(
      (s, l) => s + (l.proposed_rate > 0 ? (l.fees_usd_k * l.std_rate) / l.proposed_rate : 0),
      0,
    )
    const discount = list > 0 ? (1 - fees / multiplier / list) * 100 : 0
    return { fees, list, discount }
  }, [filtered, multiplier])

  return (
    <Paper variant="outlined" sx={{ p: 0, mb: 3, overflow: 'hidden' }}>
      <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
        <Box>
          <Typography variant="overline" color="primary">
            § 01
          </Typography>
          <Typography variant="h4">Fee-line ledger</Typography>
          <Typography variant="caption" color="text.secondary">
            {filtered.length} of {linesQ.data?.length ?? 0} activities · discount-from-list view
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} useFlexGap flexWrap="wrap">
          <Select size="small" value={productFilter} onChange={(e) => setProductFilter(e.target.value)}>
            {products.map((p) => (
              <MenuItem key={p} value={p}>
                {p === 'all' ? 'All products' : p}
              </MenuItem>
            ))}
          </Select>
          <Select size="small" value={feeTypeFilter} onChange={(e) => setFeeTypeFilter(e.target.value)}>
            {feeTypes.map((p) => (
              <MenuItem key={p} value={p}>
                {p === 'all' ? 'All fee types' : p}
              </MenuItem>
            ))}
          </Select>
          <Select size="small" value={sortBy} onChange={(e) => setSortBy(e.target.value as typeof sortBy)}>
            <MenuItem value="rev_share_pct">by revenue share</MenuItem>
            <MenuItem value="fees_usd_k">by fees ($)</MenuItem>
            <MenuItem value="proposed_rate">by proposed rate</MenuItem>
          </Select>
        </Stack>
      </Box>

      {/* Summary strip */}
      <Box
        sx={{
          backgroundColor: 'primary.dark',
          color: 'primary.contrastText',
          p: 2,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', md: '1fr 1fr 1fr 2fr' },
          gap: 3,
          alignItems: 'center',
        }}
      >
        <SummaryCell label="Total fees (proposed)" value={`$${(totals.fees / 1000).toFixed(2)}M`} />
        <SummaryCell label="Total fees (at list)" value={`$${(totals.list / 1000).toFixed(2)}M`} muted />
        <SummaryCell label="Implied discount" value={`${totals.discount.toFixed(1)}%`} accent />
        <Box>
          <Typography
            variant="caption"
            sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.75, mb: 0.5 }}
          >
            Pricing multiplier (drag)
          </Typography>
          <Slider
            value={multiplier}
            onChange={(_, v) => onMultiplierChange(v as number)}
            min={0.5}
            max={1.5}
            step={0.01}
            valueLabelDisplay="auto"
            sx={{ color: 'warning.light' }}
          />
          <Typography variant="caption" sx={{ fontFamily: 'monospace', opacity: 0.75 }}>
            × {multiplier.toFixed(2)} applied to all proposed rates
          </Typography>
        </Box>
      </Box>

      {linesQ.isLoading && (
        <Box sx={{ p: 3 }}>
          <CircularProgress size={20} />
        </Box>
      )}
      {linesQ.isError && (
        <Alert severity="error" sx={{ m: 2 }}>
          Failed to load fee lines: {(linesQ.error as Error).message}
        </Alert>
      )}

      {linesQ.data && (
        <TableContainer sx={{ maxHeight: 480 }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Product</TableCell>
                <TableCell>Activity</TableCell>
                <TableCell>Fee Type</TableCell>
                <TableCell align="right">Floor</TableCell>
                <TableCell align="right">Std</TableCell>
                <TableCell align="right">Proposed</TableCell>
                <TableCell align="center">Discount</TableCell>
                <TableCell align="right">Volume</TableCell>
                <TableCell align="right">Fees ($K)</TableCell>
                <TableCell align="right">% Rev</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filtered.map((line) => {
                const adjustedProposed = line.proposed_rate * multiplier
                const discPct = line.std_rate > 0 ? (1 - adjustedProposed / line.std_rate) * 100 : 0
                const tier = discountTier(discPct, theme)
                const adjustedFees = line.fees_usd_k * multiplier
                return (
                  <TableRow key={line.id} hover>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {line.product}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Stack>
                        <Typography variant="body2">{line.activity}</Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          {line.category}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={line.fee_type}
                        size="small"
                        color={FEE_TYPE_COLOR[line.fee_type]}
                        variant="outlined"
                        sx={{ height: 18, fontSize: '0.65rem' }}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                      {formatRate(line.floor_rate, line.rate_type)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                      {formatRate(line.std_rate, line.rate_type)}
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      {formatRate(adjustedProposed, line.rate_type)}
                      <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                        {line.rate_type}
                      </Typography>
                    </TableCell>
                    <TableCell align="center" sx={{ p: 0 }}>
                      <Box
                        sx={{
                          backgroundColor: tier.bg,
                          color: tier.fg,
                          px: 1.5,
                          py: 1,
                          fontWeight: 600,
                          fontSize: '0.8rem',
                          fontFamily: 'monospace',
                        }}
                      >
                        {discPct.toFixed(0)}%
                      </Box>
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace' }}>
                      {Math.round(line.volume).toLocaleString()}
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
                      ${Math.round(adjustedFees).toLocaleString()}
                    </TableCell>
                    <TableCell align="right" sx={{ fontFamily: 'monospace', color: 'warning.dark' }}>
                      {line.rev_share_pct.toFixed(1)}%
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Paper>
  )
}

function SummaryCell({
  label,
  value,
  muted,
  accent,
}: {
  label: string
  value: string
  muted?: boolean
  accent?: boolean
}) {
  return (
    <Box>
      <Typography
        variant="caption"
        sx={{
          display: 'block',
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          opacity: 0.75,
          mb: 0.5,
        }}
      >
        {label}
      </Typography>
      <Typography
        variant="h4"
        sx={{
          lineHeight: 1,
          opacity: muted ? 0.6 : 1,
          color: accent ? 'warning.light' : 'inherit',
        }}
      >
        {value}
      </Typography>
    </Box>
  )
}
