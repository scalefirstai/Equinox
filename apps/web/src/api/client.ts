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

// ---------------------------------------------------------------------------
// Deals (shape adopted from docs/requirements/ux/pricing-workbench.jsx)
// ---------------------------------------------------------------------------

export type Segment = 'Alts' | 'AO' | 'BBDI' | 'IM'
export type DealStatus = 'Pricing Issued' | 'In Progress' | 'Won' | 'Lost'
export type DealType = 'New Business' | 'Additional Business'

export type Deal = {
  id: string
  client: string
  segment: Segment
  lead: string
  deal_type: DealType
  status: DealStatus
  aum_usd_m: number
  ftes: number
  products: number
  activities: number
}

export type FeeType = 'Mandatory' | 'Voluntary' | 'Pass Through'
export type RateType = 'bps' | 'USD' | 'EUR'

export type FeeLine = {
  id: number
  deal_id: string
  line_seq: number
  product: string
  category: string
  activity: string
  fee_type: FeeType
  rate_type: RateType
  floor_rate: number
  std_rate: number
  proposed_rate: number
  volume: number
  fees_usd_k: number          // annualized fee revenue, in $thousands
  rev_share_pct: number       // share of this deal's total fees
}

export type Complexity = {
  deal_id: string
  instrument: number
  valuation: number
  regulatory: number
  operational: number
  data_interface: number
  change_velocity: number
  composite: number
}

export type ReferenceDeal = {
  id: string
  client: string
  similarity: number
  won: boolean
  final_bps: number
  complexity: number
  ftes: number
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

  listDeals: (params?: { status?: DealStatus }) => {
    const qs = params?.status ? `?status=${encodeURIComponent(params.status)}` : ''
    return get<Deal[]>(`/deals${qs}`)
  },
  getDeal: (id: string) => get<Deal>(`/deals/${encodeURIComponent(id)}`),
  feeLines: (deal_id: string) => get<FeeLine[]>(`/fee-lines/${encodeURIComponent(deal_id)}`),
  complexity: (deal_id: string) => get<Complexity>(`/complexity/${encodeURIComponent(deal_id)}`),
  referenceDeals: () => get<ReferenceDeal[]>('/reference-deals'),

  unitCosts: (params?: { service_line?: string }) => {
    const qs = params?.service_line ? `?service_line=${encodeURIComponent(params.service_line)}` : ''
    return get<UnitCost[]>(`/unit-costs${qs}`)
  },
}
