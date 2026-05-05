import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'

import { api, type Deal } from '@/api/client'

const STAGE_COLOR: Record<Deal['stage'], 'success' | 'error' | 'warning' | 'default'> = {
  won: 'success',
  lost: 'error',
  proposal: 'warning',
  qualified: 'default',
}

function formatAum(m: number | null): string {
  if (m == null) return '—'
  if (m >= 1000) return `$${(m / 1000).toFixed(1)}B`
  return `$${m.toFixed(0)}M`
}

export function DealWorkspacePage() {
  const dealsQ = useQuery({ queryKey: ['deals'], queryFn: () => api.listDeals() })
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const compsQ = useQuery({
    queryKey: ['comparables', selectedId],
    queryFn: () => api.comparables(selectedId!),
    enabled: !!selectedId,
  })

  return (
    <Box>
      <Typography variant="h2" gutterBottom>
        Deal Workspace
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4, maxWidth: 760 }}>
        Surface 2 (spec v3 §5). RFP intake + initial-quote pricing — comparables, cost-floor, policy
        guardrails. Phase 1 = no model. Phase 2 adds recommended price band if SF data quality permits.
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
          gap: 3,
        }}
      >
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h5" gutterBottom>
            Deals
          </Typography>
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
                    <TableCell>Type</TableCell>
                    <TableCell align="right">AUM</TableCell>
                    <TableCell align="right">Fee bps</TableCell>
                    <TableCell>Stage</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dealsQ.data.map((d) => (
                    <TableRow
                      key={d.id}
                      hover
                      selected={d.id === selectedId}
                      onClick={() => setSelectedId(d.id)}
                      sx={{ cursor: 'pointer' }}
                    >
                      <TableCell>
                        <Stack>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {d.account_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {d.id} · {d.service_lines.join(', ')}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>{d.prospect_type}</TableCell>
                      <TableCell align="right">{formatAum(d.aum_usd_m)}</TableCell>
                      <TableCell align="right">{d.quoted_fee_bps ?? '—'}</TableCell>
                      <TableCell>
                        <Chip
                          label={d.stage}
                          size="small"
                          color={STAGE_COLOR[d.stage]}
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

        <Paper variant="outlined" sx={{ p: 2 }}>
          <Typography variant="h5" gutterBottom>
            Comparables
          </Typography>
          {!selectedId && (
            <Typography variant="body2" color="text.secondary">
              Select a deal on the left to see top-similarity comparable historical deals.
            </Typography>
          )}
          {selectedId && compsQ.isLoading && <CircularProgress size={20} />}
          {selectedId && compsQ.isError && (
            <Alert severity="error">
              Failed to load comparables: {(compsQ.error as Error).message}
            </Alert>
          )}
          {compsQ.data && compsQ.data.length === 0 && (
            <Alert severity="info" variant="outlined">
              No comparables for this deal yet.
            </Alert>
          )}
          {compsQ.data && compsQ.data.length > 0 && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Account</TableCell>
                    <TableCell align="right">AUM</TableCell>
                    <TableCell align="right">Fee bps</TableCell>
                    <TableCell>Outcome</TableCell>
                    <TableCell align="right">Sim</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {compsQ.data.map((c) => (
                    <TableRow key={c.deal.id}>
                      <TableCell>
                        <Stack>
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {c.deal.account_name}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {c.deal.prospect_type} · {c.deal.service_lines.join(', ')}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell align="right">{formatAum(c.deal.aum_usd_m)}</TableCell>
                      <TableCell align="right">{c.deal.quoted_fee_bps ?? '—'}</TableCell>
                      <TableCell>
                        <Chip
                          label={c.deal.stage}
                          size="small"
                          color={STAGE_COLOR[c.deal.stage]}
                          variant="outlined"
                        />
                        {c.deal.loss_reason && (
                          <Typography variant="caption" color="text.secondary" display="block">
                            {c.deal.loss_reason}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <Typography
                          variant="body2"
                          sx={{ fontFamily: 'monospace', fontWeight: 500 }}
                        >
                          {c.similarity.toFixed(2)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Box>
    </Box>
  )
}
