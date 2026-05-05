import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'

export function ModelStudioPage() {
  return (
    <Box>
      <Typography variant="h2" gutterBottom>Model Studio</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 720 }}>
        Surface 4 — ML model registry, training, promotion, drift monitoring, lineage.
        Primary user: Quantitative Developer; read-only for Model Validator.
      </Typography>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>Spec reference</Typography>
        <Typography variant="body2" color="text.secondary" component="div" sx={{ '& p': { mb: 1.5 } }}>
          <p>
            <strong>Layout:</strong> registry browser (left); model detail (center);
            runs / drift / lineage tabs (right).
          </p>
          <p>
            <strong>Training:</strong> kick off MLflow run from UI; UI tails logs; on completion show
            metrics, confusion matrix, SHAP summary.
          </p>
          <p>
            <strong>Promotion:</strong> registered → staging → production. Each stage requires reviewer
            signoff captured in MLflow tags + Postgres workflow table.
          </p>
          <p>
            <strong>Drift view:</strong> Evidently report embedded; NannyML performance estimate chart;
            one-click "open as DAC dashboard".
          </p>
          <p>
            <strong>Use cases covered:</strong> ML-01 through ML-05.
          </p>
        </Typography>
        <Typography variant="overline" sx={{ display: 'block', mt: 2, color: 'text.secondary' }}>
          Status: skeleton — implementation Phase 4 per spec §10.
        </Typography>
      </Paper>
    </Box>
  )
}
