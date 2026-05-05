import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useTheme } from '@mui/material/styles'

const W = 760
const H = 320
const PAD = 50

const COST_BPS = 2.8
const K = 2.2
const MIDPOINT = 4.4

function generateCurve() {
  const arr: { price: number; pWin: number; margin: number }[] = []
  for (let p = 2.5; p <= 6.5 + 1e-9; p += 0.05) {
    const pWin = 1 / (1 + Math.exp(K * (p - MIDPOINT)))
    const margin = (p - COST_BPS) * pWin
    arr.push({ price: p, pWin, margin })
  }
  return arr
}

export function PriceCurve({
  currentPrice,
  onPriceChange,
}: {
  currentPrice: number
  onPriceChange: (p: number) => void
}) {
  const theme = useTheme()
  const [hoverPrice, setHoverPrice] = useState<number | null>(null)

  const points = useMemo(generateCurve, [])
  const maxMargin = useMemo(() => Math.max(...points.map((p) => p.margin)), [points])
  const optimum = useMemo(() => points.reduce((b, p) => (p.margin > b.margin ? p : b), points[0]!), [points])
  const current = useMemo(
    () =>
      points.reduce((b, p) => (Math.abs(p.price - currentPrice) < Math.abs(b.price - currentPrice) ? p : b), points[0]!),
    [points, currentPrice],
  )

  const xScale = (p: number) => PAD + ((p - 2.5) / 4) * (W - PAD * 2)
  const yScaleP = (v: number) => H - PAD - v * (H - PAD * 2)
  const yScaleM = (v: number) => H - PAD - (v / maxMargin) * (H - PAD * 2)

  const winPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(p.price)} ${yScaleP(p.pWin)}`).join(' ')
  const marginPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(p.price)} ${yScaleM(p.margin)}`).join(' ')

  const handleSvgEvent = (e: React.MouseEvent<SVGSVGElement>, commit: boolean) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - rect.left) * (W / rect.width)
    const price = 2.5 + ((x - PAD) / (W - PAD * 2)) * 4
    if (price >= 2.5 && price <= 6.5) {
      if (commit) onPriceChange(Number(price.toFixed(2)))
      else setHoverPrice(price)
    }
  }

  const winColor = theme.palette.primary.main
  const marginColor = theme.palette.warning.dark
  const optimumColor = theme.palette.success.main
  const currentColor = theme.palette.warning.main
  const ruleColor = theme.palette.divider
  const inkColor = theme.palette.text.primary
  const inkMuted = theme.palette.text.secondary

  return (
    <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="overline" color="primary">
            § 03
          </Typography>
          <Typography variant="h4">Price × win-probability</Typography>
          <Typography variant="caption" color="text.secondary">
            optimisation target: E[margin] = (price − cost) × P(win)
          </Typography>
        </Box>
        <Stack direction="row" spacing={3}>
          <Box>
            <Typography variant="caption" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.08em' }} color="text.secondary">
              Optimum
            </Typography>
            <Typography variant="h5" sx={{ color: optimumColor }}>
              {optimum.price.toFixed(2)} bps
            </Typography>
          </Box>
          <Box>
            <Typography variant="caption" sx={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.08em' }} color="text.secondary">
              Current
            </Typography>
            <Typography variant="h5" sx={{ color: currentColor }}>
              {current.price.toFixed(2)} bps
            </Typography>
          </Box>
        </Stack>
      </Stack>

      <Box sx={{ width: '100%' }}>
        <svg
          width="100%"
          viewBox={`0 0 ${W} ${H}`}
          style={{ cursor: 'crosshair', display: 'block' }}
          onMouseMove={(e) => handleSvgEvent(e, false)}
          onMouseLeave={() => setHoverPrice(null)}
          onClick={(e) => handleSvgEvent(e, true)}
        >
          {/* Grid */}
          {[0, 0.25, 0.5, 0.75, 1].map((g) => (
            <line key={`gh${g}`} x1={PAD} y1={yScaleP(g)} x2={W - PAD} y2={yScaleP(g)} stroke={ruleColor} strokeDasharray="2 4" strokeWidth={0.5} />
          ))}
          {[3, 3.5, 4, 4.5, 5, 5.5, 6].map((p) => (
            <line key={`gv${p}`} x1={xScale(p)} y1={PAD} x2={xScale(p)} y2={H - PAD} stroke={ruleColor} strokeDasharray="2 4" strokeWidth={0.5} />
          ))}

          {/* Margin shaded area */}
          <path
            d={`${marginPath} L ${xScale(6.5)} ${H - PAD} L ${xScale(2.5)} ${H - PAD} Z`}
            fill={marginColor}
            opacity={0.08}
          />

          {/* Win curve */}
          <path d={winPath} stroke={winColor} strokeWidth={2} fill="none" />
          {/* Margin curve */}
          <path d={marginPath} stroke={marginColor} strokeWidth={2} fill="none" strokeDasharray="4 3" />

          {/* Optimum marker */}
          <line x1={xScale(optimum.price)} y1={PAD} x2={xScale(optimum.price)} y2={H - PAD} stroke={optimumColor} strokeWidth={1} strokeDasharray="3 2" />
          <circle cx={xScale(optimum.price)} cy={yScaleM(optimum.margin)} r={5} fill={optimumColor} stroke={theme.palette.background.paper} strokeWidth={2} />
          <text x={xScale(optimum.price) + 8} y={yScaleM(optimum.margin) - 8} fontFamily="monospace" fontSize={10} fill={optimumColor} fontWeight={600}>
            optimum
          </text>

          {/* Current marker */}
          <line x1={xScale(current.price)} y1={PAD} x2={xScale(current.price)} y2={H - PAD} stroke={currentColor} strokeWidth={1.5} />
          <circle cx={xScale(current.price)} cy={yScaleP(current.pWin)} r={6} fill={currentColor} stroke={theme.palette.background.paper} strokeWidth={2} />
          <circle cx={xScale(current.price)} cy={yScaleM(current.margin)} r={6} fill={currentColor} stroke={theme.palette.background.paper} strokeWidth={2} />

          {/* Hover indicator */}
          {hoverPrice && (
            <line x1={xScale(hoverPrice)} y1={PAD} x2={xScale(hoverPrice)} y2={H - PAD} stroke={inkColor} strokeWidth={0.5} strokeDasharray="2 2" opacity={0.5} />
          )}

          {/* Axes */}
          <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} stroke={inkColor} strokeWidth={1} />
          <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} stroke={inkColor} strokeWidth={1} />

          {/* X labels */}
          {[3, 3.5, 4, 4.5, 5, 5.5, 6].map((p) => (
            <text key={`xl${p}`} x={xScale(p)} y={H - PAD + 18} fontFamily="monospace" fontSize={10} fill={inkMuted} textAnchor="middle">
              {p.toFixed(1)}
            </text>
          ))}
          <text x={W / 2} y={H - 8} fontFamily="monospace" fontSize={10} fill={inkMuted} textAnchor="middle" letterSpacing="0.1em">
            PRICE (bps)
          </text>

          {/* Y left (P(win)) */}
          {[0, 0.25, 0.5, 0.75, 1].map((g) => (
            <text key={`ylp${g}`} x={PAD - 8} y={yScaleP(g) + 3} fontFamily="monospace" fontSize={10} fill={winColor} textAnchor="end">
              {(g * 100).toFixed(0)}%
            </text>
          ))}
          <text x={20} y={H / 2} fontFamily="monospace" fontSize={10} fill={winColor} textAnchor="middle" transform={`rotate(-90, 20, ${H / 2})`} letterSpacing="0.08em">
            P(WIN)
          </text>

          {/* Y right (E[margin]) */}
          {[0, 0.5, 1].map((g) => (
            <text key={`ylm${g}`} x={W - PAD + 8} y={yScaleM(g * maxMargin) + 3} fontFamily="monospace" fontSize={10} fill={marginColor}>
              {(g * maxMargin).toFixed(2)}
            </text>
          ))}
          <text x={W - 14} y={H / 2} fontFamily="monospace" fontSize={10} fill={marginColor} textAnchor="middle" transform={`rotate(90, ${W - 14}, ${H / 2})`} letterSpacing="0.08em">
            E[MARGIN]
          </text>
        </svg>
      </Box>

      <Box sx={{ mt: 2, p: 1.5, backgroundColor: 'grey.100' }}>
        <Typography variant="body2" color="text.secondary">
          <Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
            At {current.price.toFixed(2)} bps:
          </Box>{' '}
          win probability is{' '}
          <Box component="span" sx={{ color: 'primary.main', fontWeight: 600 }}>
            {(current.pWin * 100).toFixed(0)}%
          </Box>
          , expected margin is{' '}
          <Box component="span" sx={{ color: 'warning.dark', fontWeight: 600 }}>
            {current.margin.toFixed(2)} bps
          </Box>
          .{' '}
          {current.price > optimum.price + 0.2 &&
            'Pricing is above optimum — margin is being left on the table by missed wins. '}
          {current.price < optimum.price - 0.2 && 'Pricing is below optimum — winning more deals at lower margin. '}
          {Math.abs(current.price - optimum.price) <= 0.2 && 'Within 5bps of expected-margin optimum. '}
          <Box component="em" sx={{ color: 'text.secondary' }}>
            Click curve to set; SHAP rationale on hover.
          </Box>
        </Typography>
      </Box>
    </Paper>
  )
}
