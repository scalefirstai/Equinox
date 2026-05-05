import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'

import { api } from '@/api/client'

import { ComplexityPanel } from '@/components/deal-workbench/ComplexityPanel'
import { DealHeader } from '@/components/deal-workbench/DealHeader'
import { DealSelector } from '@/components/deal-workbench/DealSelector'
import { FeeLedger } from '@/components/deal-workbench/FeeLedger'
import { PriceCurve } from '@/components/deal-workbench/PriceCurve'
import { ReferencePanel } from '@/components/deal-workbench/ReferencePanel'
import { SimulationPanel } from '@/components/deal-workbench/SimulationPanel'

export function DealWorkbenchPage() {
  const { dealId } = useParams({ from: '/deal-workbench/$dealId' })

  const dealsQ = useQuery({ queryKey: ['deals'], queryFn: () => api.listDeals() })
  const dealQ = useQuery({ queryKey: ['deal', dealId], queryFn: () => api.getDeal(dealId) })

  const [multiplier, setMultiplier] = useState(1.0)
  const [currentPrice, setCurrentPrice] = useState(4.2)

  if (dealQ.isError) {
    return (
      <Box>
        <Alert
          severity="error"
          action={
            <Button color="inherit" size="small" component={Link} to="/active-deals">
              Back to Active Deals
            </Button>
          }
        >
          Deal not found: <code>{dealId}</code>
        </Alert>
      </Box>
    )
  }

  return (
    <Box>
      {dealsQ.data && <DealSelector deals={dealsQ.data} selectedId={dealId} />}

      {dealQ.isLoading && <CircularProgress size={24} />}
      {dealQ.data && <DealHeader deal={dealQ.data} />}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' },
          gap: 3,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <FeeLedger dealId={dealId} multiplier={multiplier} onMultiplierChange={setMultiplier} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <ComplexityPanel dealId={dealId} />
        </Box>
        <Box sx={{ gridColumn: '1 / -1', minWidth: 0 }}>
          <PriceCurve currentPrice={currentPrice} onPriceChange={setCurrentPrice} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <ReferencePanel currentBps={currentPrice} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <SimulationPanel basePrice={currentPrice} />
        </Box>
      </Box>
    </Box>
  )
}
