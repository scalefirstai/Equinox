import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'

export function FvWorkbenchPage() {
  return (
    <Box>
      <Typography variant="h2" gutterBottom>Fair-Value Workbench</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 720 }}>
        Surface 2 — fair-value pricing, sensitivities, comparables, audit history.
        Primary user: Pricing Analyst (with Quant Developer crossover).
      </Typography>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>Spec reference</Typography>
        <Typography variant="body2" color="text.secondary" component="div" sx={{ '& p': { mb: 1.5 } }}>
          <p>
            <strong>Layout:</strong> instrument search top; tabs <code>[Pricing | Sensitivities | Comparables | History | Audit]</code>;
            bottom action bar.
          </p>
          <p>
            <strong>Pricing tab:</strong> pricing-svc dispatches ORE / QuantLib run; returns NPV, Greeks,
            scenario cube. Plotly displays sensitivity smile, term structure.
          </p>
          <p>
            <strong>Comparables tab:</strong> Feast online-store query for similar instruments
            (sector, rating, duration bucket, currency).
          </p>
          <p>
            <strong>Audit tab:</strong> every prior price with attribution (vendor / model / override / approver).
            Read model from Postgres + S3 audit log.
          </p>
          <p>
            <strong>Use cases covered:</strong> PA-02 (Price challenge), PA-03 (Fair-value model run),
            PA-07 (Methodology benchmarking).
          </p>
        </Typography>
        <Typography variant="overline" sx={{ display: 'block', mt: 2, color: 'text.secondary' }}>
          Status: skeleton — implementation Phase 2 per spec §10.
        </Typography>
      </Paper>
    </Box>
  )
}
