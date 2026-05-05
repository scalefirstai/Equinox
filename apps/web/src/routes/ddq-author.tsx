import Box from '@mui/material/Box'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'

export function DdqAuthorPage() {
  return (
    <Box>
      <Typography variant="h2" gutterBottom>DDQ Author</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 720 }}>
        Surface 3 — Due Diligence Questionnaire authoring with citation-grounded LLM drafting.
        Primary user: DDQ Author.
      </Typography>
      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>Spec reference</Typography>
        <Typography variant="body2" color="text.secondary" component="div" sx={{ '& p': { mb: 1.5 } }}>
          <p>
            <strong>Layout:</strong> split-pane — left = questionnaire structure tree; right = working
            answer with inline citations.
          </p>
          <p>
            <strong>Drafting flow:</strong> Select question → ddq-svc retrieves evidence (BM25 + vector
            hybrid over OpenSearch) → LLM drafts with citations → analyst edits → cross-fund consistency
            check → save draft.
          </p>
          <p>
            <strong>Citations:</strong> every claim links to a source paragraph. Click cite → opens source
            in side panel.
          </p>
          <p>
            <strong>Approval:</strong> submit to reviewer; reviewer comments inline (CodeMirror with comment
            plugin); approve = lock + version bump.
          </p>
          <p>
            <strong>Use cases covered:</strong> DDQ-01 through DDQ-06.
          </p>
        </Typography>
        <Typography variant="overline" sx={{ display: 'block', mt: 2, color: 'text.secondary' }}>
          Status: skeleton — implementation Phase 3 per spec §10.
        </Typography>
      </Paper>
    </Box>
  )
}
