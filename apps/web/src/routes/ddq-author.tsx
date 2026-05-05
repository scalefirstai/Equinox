import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useQuery } from '@tanstack/react-query'

import { api, type ChunkType } from '@/api/client'

const SUGGESTED = [
  'platform availability and uptime',
  'data residency and cross-border transfer',
  'cyber incident response',
  'segregation of duties',
  'client audit rights',
  'business continuity RTO RPO',
] as const

export function DdqAuthorPage() {
  const [question, setQuestion] = useState('')
  const [submitted, setSubmitted] = useState('')

  const retrieval = useQuery({
    queryKey: ['retrieve', submitted],
    queryFn: () => api.retrieve({ question: submitted, top_k: 5 }),
    enabled: submitted.length > 0,
  })

  const submit = (q: string) => {
    setQuestion(q)
    setSubmitted(q)
  }

  return (
    <Box>
      <Typography variant="h2" gutterBottom>
        DDQ Author
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3, maxWidth: 760 }}>
        Surface 1 (centerpiece, spec v3 §5 + §7). Walking-skeleton wires `/retrieve` against the
        seeded DuckDB corpus. Production retrieval = OpenSearch BM25 + dense + cross-encoder rerank.
      </Typography>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <TextField
          fullWidth
          label="DDQ question"
          placeholder="e.g. What is your platform uptime?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && question.trim()) submit(question.trim())
          }}
        />
        <Button
          variant="contained"
          size="large"
          disabled={!question.trim()}
          onClick={() => submit(question.trim())}
          sx={{ minWidth: 140 }}
        >
          Retrieve
        </Button>
      </Stack>

      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 4 }}>
        <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center', mr: 1 }}>
          Try:
        </Typography>
        {SUGGESTED.map((q) => (
          <Chip
            key={q}
            label={q}
            size="small"
            variant="outlined"
            onClick={() => submit(q)}
            sx={{ cursor: 'pointer' }}
          />
        ))}
      </Stack>

      {retrieval.isLoading && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, my: 4 }}>
          <CircularProgress size={20} />
          <Typography variant="body2">Searching corpus…</Typography>
        </Box>
      )}

      {retrieval.isError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          Retrieval failed: {(retrieval.error as Error).message}
        </Alert>
      )}

      {retrieval.data && (
        <Box>
          <Typography variant="h5" gutterBottom>
            {retrieval.data.citations.length} citation
            {retrieval.data.citations.length === 1 ? '' : 's'}
            {retrieval.data.query_tokens.length > 0 && (
              <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 2 }}>
                tokens: {retrieval.data.query_tokens.join(', ')}
              </Typography>
            )}
          </Typography>

          {retrieval.data.citations.length === 0 && (
            <Alert severity="info" variant="outlined">
              No matching chunks. Try a different phrasing or one of the suggestions above.
            </Alert>
          )}

          <Stack spacing={2}>
            {retrieval.data.citations.map((c) => (
              <Paper key={c.chunk_id} variant="outlined" sx={{ p: 2.5 }}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="baseline"
                  sx={{ mb: 1 }}
                >
                  <Typography variant="h6" sx={{ flex: 1, mr: 2 }}>
                    {c.title}
                  </Typography>
                  <ChunkTypeChip type={c.chunk_type} />
                </Stack>
                <Stack
                  direction="row"
                  spacing={2}
                  useFlexGap
                  flexWrap="wrap"
                  sx={{ mb: 1.5 }}
                >
                  <Typography variant="caption" color="text.secondary">
                    <code>[{c.chunk_id}]</code>
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    score {c.score.toFixed(2)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    approved {new Date(c.approved_at).toLocaleDateString()} · {c.approver}
                  </Typography>
                </Stack>
                <Typography variant="body2" sx={{ mb: 1.5 }}>
                  {c.excerpt}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ wordBreak: 'break-all' }}>
                  source: {c.source_uri}
                </Typography>
              </Paper>
            ))}
          </Stack>
        </Box>
      )}
    </Box>
  )
}

const CHUNK_TYPE_COLOR: Record<ChunkType, 'primary' | 'secondary' | 'info' | 'success' | 'default'> = {
  control: 'primary',
  capability: 'secondary',
  qa_pair: 'info',
  policy: 'success',
  boilerplate: 'default',
}

function ChunkTypeChip({ type }: { type: ChunkType }) {
  return <Chip label={type} size="small" color={CHUNK_TYPE_COLOR[type]} variant="outlined" />
}
