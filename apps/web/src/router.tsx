import { createRootRoute, createRoute, createRouter } from '@tanstack/react-router'

import { RootLayout } from './routes/__root'
import { HomePage } from './routes/index'
import { NavOversightPage } from './routes/nav-oversight'
import { FvWorkbenchPage } from './routes/fv-workbench'
import { DdqAuthorPage } from './routes/ddq-author'
import { ModelStudioPage } from './routes/model-studio'

const rootRoute = createRootRoute({ component: RootLayout })

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: HomePage })
const navOversightRoute = createRoute({ getParentRoute: () => rootRoute, path: '/nav-oversight', component: NavOversightPage })
const fvWorkbenchRoute = createRoute({ getParentRoute: () => rootRoute, path: '/fv-workbench', component: FvWorkbenchPage })
const ddqAuthorRoute = createRoute({ getParentRoute: () => rootRoute, path: '/ddq-author', component: DdqAuthorPage })
const modelStudioRoute = createRoute({ getParentRoute: () => rootRoute, path: '/model-studio', component: ModelStudioPage })

const routeTree = rootRoute.addChildren([
  indexRoute,
  navOversightRoute,
  fvWorkbenchRoute,
  ddqAuthorRoute,
  modelStudioRoute,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
