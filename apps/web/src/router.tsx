import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'

import { RootLayout } from './routes/__root'
import { HomePage } from './routes/index'
import { ActiveDealsPage } from './routes/active-deals'
import { CostToServePage } from './routes/cost-to-serve'
import { DdqAuthorPage } from './routes/ddq-author'
import { DealWorkbenchPage } from './routes/deal-workbench'

const rootRoute = createRootRoute({ component: RootLayout })

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
})
const activeDealsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/active-deals',
  component: ActiveDealsPage,
})
const dealWorkbenchRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/deal-workbench/$dealId',
  component: DealWorkbenchPage,
})
const ddqAuthorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/ddq-author',
  component: DdqAuthorPage,
})
const costToServeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cost-to-serve',
  component: CostToServePage,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  activeDealsRoute,
  dealWorkbenchRoute,
  ddqAuthorRoute,
  costToServeRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
