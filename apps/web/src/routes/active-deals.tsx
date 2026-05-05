import { useMemo, useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { api, type Deal, type DealStatus, type Segment } from '@/api/client'

const SEGMENT_COLOR: Record<Segment, 'primary' | 'secondary' | 'info' | 'warning'> = {
  BBDI: 'primary',
  AO: 'secondary',
  Alts: 'info',
  IM: 'warning',
}

const STATUS_COLOR: Record<DealStatus, 'success' | 'warning' | 'default' | 'error'> = {
  'Pricing Issued': 'success',
  'In Progress': 'warning',
  Won: 'success',
  Lost: 'error',
}

function formatAum(m: number): string {
  if (m >= 1000) return `$${(m / 1000).toFixed(1)}B`
  return `$${m.toFixed(0)}M`
}

export function ActiveDealsPage() {
  const navigate = useNavigate()
  const dealsQ = useQuery({ queryKey: ['deals'], queryFn: () => api.listDeals() })

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | DealStatus>('all')

  const filtered = useMemo<Deal[]>(() => {
    if (!dealsQ.data) return []
    const q = search.trim().toLowerCase()
    return dealsQ.data.filter((d) => {
      if (statusFilter !== 'all' && d.status !== statusFilter) return false
      if (q && !d.client.toLowerCase().includes(q) && !d.id.toLowerCase().includes(q)) return false
      return true
    })
  }, [dealsQ.data, search, statusFilter])

  const kpis = useMemo(() => {
    const all = dealsQ.data ?? []
    return {
      tracker: all.length,
      active: all.filter((d) => d.status === 'In Progress' || d.status === 'Pricing Issued').length,
      issued: all.filter((d) => d.status === 'Pricing Issued').length,
      totalAum: all.reduce((sum, d) => sum + d.aum_usd_m, 0),
    }
  }, [dealsQ.data])

  return (
    <Box>
      <Typography variant="h2" gutterBottom>
        Active Deals
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 760 }}>
        Pipeline overview. Click a row to open the Deal Workbench for per-deal pricing analysis.
        Spec v3 §11 row 12.
      </Typography>

      <Paper variant="outlined" sx={{ p: 2.5, mb: 3 }}>
        <Stack direction="row" spacing={5} useFlexGap flexWrap="wrap">
          <Kpi label="Tracker · all deals" value={kpis.tracker.toString()} />
          <Kpi label="Active" value={kpis.active.toString()} />
          <Kpi label="Pricing issued" value={kpis.issued.toString()} />
          <Kpi label="Total AUM" value={formatAum(kpis.totalAum)} />
        </Stack>
      </Paper>

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
          <TextField
            size="small"
            placeholder="Search by client or deal ID…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ flex: 1, maxWidth: 360 }}
          />
          <Select
            size="small"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | DealStatus)}
            sx={{ minWidth: 180 }}
          >
            <MenuItem value="all">All statuses</MenuItem>
            <MenuItem value="Pricing Issued">Pricing Issued</MenuItem>
            <MenuItem value="In Progress">In Progress</MenuItem>
            <MenuItem value="Won">Won</MenuItem>
            <MenuItem value="Lost">Lost</MenuItem>
          </Select>
          <Box sx={{ flex: 1 }} />
          <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center' }}>
            {filtered.length} of {dealsQ.data?.length ?? 0}
          </Typography>
        </Stack>

        {dealsQ.isLoading && <CircularProgress size={20} />}
        {dealsQ.isError && (
          <Alert severity="error">Failed to load deals: {(dealsQ.error as Error).message}</Alert>
        )}

        {dealsQ.data && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Deal</TableCell>
                  <TableCell>Segment</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Lead</TableCell>
                  <TableCell align="right">AUM</TableCell>
                  <TableCell align="right">Products</TableCell>
                  <TableCell align="right">Activities</TableCell>
                  <TableCell align="right">FTE</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((d) => (
                  <TableRow
                    key={d.id}
                    hover
                    onClick={() =>
                      navigate({ to: '/deal-workbench/$dealId', params: { dealId: d.id } })
                    }
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>
                      <Stack>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {d.client}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {d.id}
                        </Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={d.segment}
                        size="small"
                        color={SEGMENT_COLOR[d.segment]}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">{d.deal_type}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {d.lead}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">{formatAum(d.aum_usd_m)}</TableCell>
                    <TableCell align="right">{d.products}</TableCell>
                    <TableCell align="right">{d.activities}</TableCell>
                    <TableCell align="right">{d.ftes}</TableCell>
                    <TableCell>
                      <Chip
                        label={d.status}
                        size="small"
                        color={STATUS_COLOR[d.status]}
                        variant="outlined"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>
    </Box>
  )
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.7rem' }}
      >
        {label}
      </Typography>
      <Typography variant="h3" sx={{ lineHeight: 1, mt: 0.5 }}>
        {value}
      </Typography>
    </Box>
  )
}
