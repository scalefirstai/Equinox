import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'

import { RootLayout } from './routes/__root'
import { HomePage } from './routes/index'
import { DdqAuthorPage } from './routes/ddq-author'
import { DealWorkspacePage } from './routes/deal-workspace'
import { CostToServePage } from './routes/cost-to-serve'

const rootRoute = createRootRoute({ component: RootLayout })

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: HomePage,
})
const ddqAuthorRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/ddq-author',
  component: DdqAuthorPage,
})
const dealWorkspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/deal-workspace',
  component: DealWorkspacePage,
})
const costToServeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/cost-to-serve',
  component: CostToServePage,
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  ddqAuthorRoute,
  dealWorkspaceRoute,
  costToServeRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
