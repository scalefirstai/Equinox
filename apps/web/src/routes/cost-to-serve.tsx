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

import { api, type UnitCost } from '@/api/client'

function groupByServiceLine(rows: UnitCost[]): Record<string, UnitCost[]> {
  return rows.reduce<Record<string, UnitCost[]>>((acc, r) => {
    if (!acc[r.service_line]) acc[r.service_line] = []
    acc[r.service_line]!.push(r)
    return acc
  }, {})
}

export function CostToServePage() {
  const costsQ = useQuery({ queryKey: ['unit-costs'], queryFn: () => api.unitCosts() })

  const grouped = costsQ.data ? groupByServiceLine(costsQ.data) : {}
  const staleCount = costsQ.data?.filter((c) => c.is_stale).length ?? 0
  const total = costsQ.data?.length ?? 0
  const freshness = total > 0 ? Math.round((1 - staleCount / total) * 100) : 0

  return (
    <Box>
      <Typography variant="h2" gutterBottom>
        Cost-to-Serve Studio
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 760 }}>
        Surface 3 (spec v3 §5 + §1 Implication 4). Service-line owners maintain unit costs.
        Without billing data, freshness discipline is the load-bearing operational control —
        stale unit costs make recommended prices misleading.
      </Typography>

      {costsQ.isLoading && <CircularProgress size={20} />}
      {costsQ.isError && (
        <Alert severity="error">Failed to load unit costs: {(costsQ.error as Error).message}</Alert>
      )}

      {costsQ.data && (
        <>
          <Paper variant="outlined" sx={{ p: 2, mb: 3, maxWidth: 760 }}>
            <Stack direction="row" spacing={4} alignItems="center" useFlexGap flexWrap="wrap">
              <Stack>
                <Typography variant="caption" color="text.secondary">
                  Total components
                </Typography>
                <Typography variant="h4">{total}</Typography>
              </Stack>
              <Stack>
                <Typography variant="caption" color="text.secondary">
                  Freshness (≤6mo)
                </Typography>
                <Typography variant="h4" color={freshness >= 90 ? 'success.main' : 'warning.main'}>
                  {freshness}%
                </Typography>
              </Stack>
              <Stack>
                <Typography variant="caption" color="text.secondary">
                  Stale (review needed)
                </Typography>
                <Typography variant="h4" color={staleCount === 0 ? 'success.main' : 'warning.main'}>
                  {staleCount}
                </Typography>
              </Stack>
              <Chip
                label={`Target ≥ 90% per success metric`}
                size="small"
                color="primary"
                variant="outlined"
              />
            </Stack>
          </Paper>

          {Object.entries(grouped).map(([line, rows]) => (
            <Paper key={line} variant="outlined" sx={{ p: 2, mb: 3 }}>
              <Typography variant="h5" gutterBottom>
                {line}
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Component</TableCell>
                      <TableCell align="right">Unit cost (USD)</TableCell>
                      <TableCell>Basis</TableCell>
                      <TableCell>Last reviewed</TableCell>
                      <TableCell>Owner</TableCell>
                      <TableCell>Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>{r.component}</TableCell>
                        <TableCell align="right">
                          <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                            ${r.unit_cost_usd.toFixed(2)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary">
                            {r.unit_basis}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {new Date(r.last_reviewed).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" color="text.secondary">
                            {r.owner}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {r.is_stale ? (
                            <Chip label="stale" size="small" color="warning" />
                          ) : (
                            <Chip label="current" size="small" color="success" variant="outlined" />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          ))}
        </>
      )}
    </Box>
  )
}
