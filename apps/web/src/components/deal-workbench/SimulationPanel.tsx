import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

type Scenario = 'base' | 'stress' | 'upside'

const SCENARIO_PARAMS: Record<
  Scenario,
  { aumGrowth: [number, number]; feeCompression: [number, number]; l3Drift: [number, number] }
> = {
  base: { aumGrowth: [0.05, 0.12], feeCompression: [0.0, 0.03], l3Drift: [0.0, 0.05] },
  stress: { aumGrowth: [-0.1, 0.05], feeCompression: [0.04, 0.1], l3Drift: [0.05, 0.2] },
  upside: { aumGrowth: [0.1, 0.2], feeCompression: [-0.02, 0.02], l3Drift: [-0.02, 0.02] },
}

const N_SIMS = 1000
const BATCH = 25
const TICK_MS = 30

export function SimulationPanel({ basePrice }: { basePrice: number }) {
  const theme = useTheme()
  const [scenario, setScenario] = useState<Scenario>('base')
  const [iterations, setIterations] = useState(0)
  const [results, setResults] = useState<number[]>([])
  const [running, setRunning] = useState(false)

  const runSim = () => {
    setIterations(0)
    setResults([])
    setRunning(true)
    const sims: number[] = []
    let i = 0
    const params = SCENARIO_PARAMS[scenario]

    const interval = setInterval(() => {
      for (let j = 0; j < BATCH && i < N_SIMS; j++, i++) {
        const aumG = params.aumGrowth[0] + Math.random() * (params.aumGrowth[1] - params.aumGrowth[0])
        const compr = params.feeCompression[0] + Math.random() * (params.feeCompression[1] - params.feeCompression[0])
        const l3 = params.l3Drift[0] + Math.random() * (params.l3Drift[1] - params.l3Drift[0])

        const yr1 = basePrice * (1 - compr) * 4.2
        const yr2 = yr1 * (1 + aumG) * (1 - compr) * (1 + l3 * 0.3)
        const yr3 = yr2 * (1 + aumG) * (1 - compr) * (1 + l3 * 0.5)
        const cost1 = 2.8 * 4.2 * (1 + l3 * 0.6)
        const cost2 = cost1 * (1 + aumG * 0.7)
        const cost3 = cost2 * (1 + aumG * 0.7)

        const npv = (yr1 - cost1) + (yr2 - cost2) / 1.08 + (yr3 - cost3) / 1.166
        sims.push(npv)
      }
      setIterations(i)
      if (i >= N_SIMS) {
        clearInterval(interval)
        setResults(sims.slice().sort((a, b) => a - b))
        setRunning(false)
      }
    }, TICK_MS)
  }

  const stats = useMemo(() => {
    if (results.length === 0) return null
    return {
      p10: results[Math.floor(results.length * 0.1)]!,
      p50: results[Math.floor(results.length * 0.5)]!,
      p90: results[Math.floor(results.length * 0.9)]!,
      min: results[0]!,
      max: results[results.length - 1]!,
    }
  }, [results])

  const histogram = useMemo(() => {
    if (results.length === 0) return [] as { x: number; count: number }[]
    const buckets = 30
    const min = results[0]!
    const max = results[results.length - 1]!
    const bw = (max - min) / buckets
    const bins = Array(buckets).fill(0) as number[]
    results.forEach((r) => {
      const idx = Math.min(buckets - 1, Math.floor((r - min) / bw))
      bins[idx] = (bins[idx] ?? 0) + 1
    })
    return bins.map((count, i) => ({ x: min + i * bw, count }))
  }, [results])

  const bins = histogram
  const histW = 760
  const histH = 200
  const maxCount = bins.length > 0 ? Math.max(...bins.map((b) => b.count)) : 1

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'flex-start' }} sx={{ mb: 2 }} spacing={1}>
        <Box>
          <Typography variant="overline" color="primary">
            § 05
          </Typography>
          <Typography variant="h4">Monte Carlo simulation</Typography>
          <Typography variant="caption" color="text.secondary">
            3-year NPV distribution under AUM ramp · fee compression · L3 drift
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={scenario}
            onChange={(_, v: Scenario | null) => v && setScenario(v)}
          >
            <ToggleButton value="base">base</ToggleButton>
            <ToggleButton value="stress">stress</ToggleButton>
            <ToggleButton value="upside">upside</ToggleButton>
          </ToggleButtonGroup>
          <Button variant="contained" color="warning" onClick={runSim} disabled={running}>
            Run · 1,000
          </Button>
        </Stack>
      </Stack>

      {running && iterations < N_SIMS && (
        <Box sx={{ mb: 2 }}>
          <Typography variant="caption" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
            Running… {iterations} / {N_SIMS}
          </Typography>
          <LinearProgress variant="determinate" value={(iterations / N_SIMS) * 100} sx={{ mt: 0.5 }} />
        </Box>
      )}

      {!stats && !running && (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            Select a scenario and run the simulation to generate a 3-year NPV distribution.
            <br />
            P10 / P50 / P90 bands feed the credit-committee approval pack.
          </Typography>
        </Box>
      )}

      {stats && (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 3,
              pb: 2,
              mb: 2,
              borderBottom: 1,
              borderColor: 'divider',
            }}
          >
            <StatCell label="P10 (downside)" value={`$${(stats.p10 / 1000).toFixed(2)}M`} color="error.main" />
            <StatCell label="P50 (median)" value={`$${(stats.p50 / 1000).toFixed(2)}M`} color="primary.main" />
            <StatCell label="P90 (upside)" value={`$${(stats.p90 / 1000).toFixed(2)}M`} color="success.main" />
          </Box>

          <Box sx={{ width: '100%' }}>
            <svg width="100%" viewBox={`0 0 ${histW} ${histH}`} style={{ display: 'block' }}>
              {bins.map((b, i) => {
                const bw = histW / bins.length
                const h = (b.count / maxCount) * (histH - 20)
                const isP10 = b.x <= stats.p10
                const isP90 = b.x >= stats.p90
                const fill = isP10
                  ? theme.palette.error.main
                  : isP90
                    ? theme.palette.success.main
                    : theme.palette.primary.main
                return <rect key={i} x={i * bw} y={histH - 20 - h} width={bw - 1} height={h} fill={fill} opacity={0.7} />
              })}
              {/* Median line */}
              {(() => {
                const min = bins[0]!.x
                const max = bins[bins.length - 1]!.x
                const x = ((stats.p50 - min) / (max - min)) * histW
                return (
                  <g>
                    <line x1={x} y1={10} x2={x} y2={histH - 20} stroke={theme.palette.text.primary} strokeWidth={1.5} strokeDasharray="3 3" />
                    <text x={x + 6} y={20} fontFamily="monospace" fontSize={10} fill={theme.palette.text.primary} fontWeight={600}>
                      P50
                    </text>
                  </g>
                )
              })()}
              <line x1={0} y1={histH - 20} x2={histW} y2={histH - 20} stroke={theme.palette.text.primary} strokeWidth={1} />
              <text x={0} y={histH - 4} fontFamily="monospace" fontSize={10} fill={theme.palette.text.secondary}>
                ${(bins[0]!.x / 1000).toFixed(1)}M
              </text>
              <text x={histW} y={histH - 4} fontFamily="monospace" fontSize={10} fill={theme.palette.text.secondary} textAnchor="end">
                ${(bins[bins.length - 1]!.x / 1000).toFixed(1)}M
              </text>
            </svg>
          </Box>
        </>
      )}
    </Paper>
  )
}

function StatCell({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <Box>
      <Typography variant="caption" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.08em' }} color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h4" sx={{ lineHeight: 1, mt: 0.5, color }}>
        {value}
      </Typography>
    </Box>
  )
}
