import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'

export function NavOversightPage() {
  return (
    <Box>
      <Typography variant="h2" gutterBottom>NAV Oversight</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 720 }}>
        Surface 1 — daily NAV oversight, exception queue, override approval workflow.
        Primary user: Pricing Analyst.
      </Typography>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>Spec reference</Typography>
        <Typography variant="body2" color="text.secondary" component="div" sx={{ '& p': { mb: 1.5 } }}>
          <p>
            <strong>Layout:</strong> left = exception queue (filterable AG Grid); main = selected
            exception detail; right rail = ML predictions, similar past cases, suggested resolution.
          </p>
          <p>
            <strong>Real-time:</strong> WebSocket subscription to exception-stream Kafka topic.
          </p>
          <p>
            <strong>Workflow:</strong> Investigate → propose action (override / accept / escalate) → submit
            → ledger-svc records → Dagster sensor triggers downstream NAV recalc.
          </p>
          <p>
            <strong>Use cases covered:</strong> PA-01 (Daily NAV oversight), PA-04 (Stale price detection),
            PA-05 (Override approval), PA-06 (NAV break root-cause), PA-08 (Concentration / limit checks).
          </p>
        </Typography>
        <Typography variant="overline" sx={{ display: 'block', mt: 2, color: 'text.secondary' }}>
          Status: skeleton — implementation Phase 1 per spec §10.
        </Typography>
      </Paper>
    </Box>
  )
}
