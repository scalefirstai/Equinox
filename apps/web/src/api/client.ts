// Typed client for rfp-ddq-svc.
// Vite proxies /api → http://localhost:8000 (see vite.config.ts).

export type ChunkType = 'qa_pair' | 'control' | 'capability' | 'policy' | 'boilerplate'

export type Citation = {
  chunk_id: string
  score: number
  source_uri: string
  chunk_type: ChunkType
  title: string
  excerpt: string
  approved_at: string
  approver: string
}

export type RetrieveResponse = {
  citations: Citation[]
  query_tokens: string[]
}

export type RetrieveRequest = {
  question: string
  service_line?: string
  chunk_types?: ChunkType[]
  top_k?: number
}

export type Deal = {
  id: string
  account_name: string
  prospect_type: string
  service_lines: string[]
  aum_usd_m: number | null
  stage: 'qualified' | 'proposal' | 'won' | 'lost'
  quoted_fee_bps: number | null
  close_date: string | null
  competitor: string | null
  loss_reason: string | null
}

export type Comparable = {
  deal: Deal
  similarity: number
}

export type UnitCost = {
  id: number
  service_line: string
  component: string
  unit_cost_usd: number
  unit_basis: string
  last_reviewed: string
  owner: string
  is_stale: boolean
}

export type Health = {
  status: string
  service: string
  version: string
  db: string
}

const BASE = '/api'

class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public body?: string,
  ) {
    super(`${status} ${statusText}`)
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new ApiError(res.status, res.statusText, await res.text().catch(() => ''))
  return res.json() as Promise<T>
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new ApiError(res.status, res.statusText, await res.text().catch(() => ''))
  return res.json() as Promise<T>
}

export const api = {
  health: () => get<Health>('/healthz'),
  ready: () => get<Health>('/readyz'),

  retrieve: (req: RetrieveRequest) => post<RetrieveResponse>('/retrieve', req),

  listDeals: (params?: { stage?: Deal['stage'] }) => {
    const qs = params?.stage ? `?stage=${encodeURIComponent(params.stage)}` : ''
    return get<Deal[]>(`/deals${qs}`)
  },
  getDeal: (id: string) => get<Deal>(`/deals/${encodeURIComponent(id)}`),
  comparables: (id: string, top_k = 5) =>
    get<Comparable[]>(`/comparables/${encodeURIComponent(id)}?top_k=${top_k}`),

  unitCosts: (params?: { service_line?: string }) => {
    const qs = params?.service_line ? `?service_line=${encodeURIComponent(params.service_line)}` : ''
    return get<UnitCost[]>(`/unit-costs${qs}`)
  },
}
