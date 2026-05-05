// Shared formatters + color mappings for the Deal Workbench panels.
// Maps the prototype's editorial palette (oxblood/ochre/gold/teal) onto MUI semantic
// colors so the UX stays on BNY corporate navy + Avenir Next per spec §11 row 10.

import type { DealStatus, FeeType, Segment } from '@/api/client'

export const SEGMENT_COLOR: Record<Segment, 'primary' | 'secondary' | 'info' | 'warning'> = {
  BBDI: 'primary',
  AO: 'secondary',
  Alts: 'info',
  IM: 'warning',
}

export const STATUS_COLOR: Record<DealStatus, 'success' | 'warning' | 'default' | 'error'> = {
  'Pricing Issued': 'success',
  'In Progress': 'warning',
  Won: 'success',
  Lost: 'error',
}

export const FEE_TYPE_COLOR: Record<FeeType, 'warning' | 'success' | 'default'> = {
  Mandatory: 'warning',
  Voluntary: 'success',
  'Pass Through': 'default',
}

export type DiscountTier = {
  bg: string
  fg: string
  label: string
}

// Discount-from-list heatmap. Maps prototype's 5-band palette onto BNY-aligned MUI
// semantic colors. Bands: <10% (light), <25% (low), <40% (mid), <55% (high), ≥55% (deep).
export function discountTier(pct: number, theme: {
  palette: {
    primary: { main: string; light: string; dark: string }
    success: { main: string; light: string; dark: string }
    info: { main: string; light: string; dark: string }
    warning: { main: string; light: string; dark: string }
    error: { main: string; light: string; dark: string }
    grey: { 100: string; 200: string; 700: string }
  }
}): DiscountTier {
  if (pct < 10) return { bg: theme.palette.grey[100], fg: theme.palette.primary.dark, label: 'list-near' }
  if (pct < 25) return { bg: theme.palette.success.light, fg: theme.palette.success.dark, label: 'shallow' }
  if (pct < 40) return { bg: theme.palette.info.light, fg: theme.palette.info.dark, label: 'medium' }
  if (pct < 55) return { bg: theme.palette.warning.light, fg: theme.palette.warning.dark, label: 'deep' }
  return { bg: theme.palette.error.light, fg: theme.palette.error.dark, label: 'extreme' }
}

// Complexity sub-score color band: same logic, but scored 0-100.
export function complexityColor(
  v: number,
  palette: {
    success: { main: string }
    info: { main: string }
    warning: { main: string }
    error: { main: string }
  },
): string {
  if (v > 70) return palette.error.main
  if (v > 50) return palette.warning.main
  if (v > 30) return palette.info.main
  return palette.success.main
}

export function formatAum(m: number): string {
  if (m >= 1000) return `$${(m / 1000).toFixed(1)}B`
  return `$${m.toFixed(0)}M`
}

export function formatRate(rate: number, rateType: string): string {
  if (rateType === 'bps') return rate.toFixed(2)
  if (rate >= 1000) return Math.round(rate).toLocaleString()
  return rate.toFixed(2)
}

export function formatFeesK(feesK: number): string {
  // feesK is in $thousands; format as "$Xk" or "$Y.YYM"
  if (feesK >= 1000) return `$${(feesK / 1000).toFixed(2)}M`
  return `$${Math.round(feesK)}K`
}
