import { createRouter, defineRoutes, intentPreload } from '@solidjs/router'

import { Protected } from './components/auth-guards/protected'
import { PublicOnly } from './components/auth-guards/public-only'
import { Layout } from './components/layout/layout'
import { LandingPage } from './routes'
import NotFound from './routes/[...404]'
import { CheckoutPage } from './routes/checkout'
import { CheckoutDonePage } from './routes/checkout-done'
import { CollectionDetailPage } from './routes/collection-detail'
import { CollectionsPage } from './routes/collections'
import { ConfigDetail } from './routes/config-detail'
import { ConfigNew } from './routes/config-new'
import { Home } from './routes/home'
import { LoginPage } from './routes/login'
import { OperationGuidePage } from './routes/operation-guide'
import { ProfilePage } from './routes/profile'
import { RegisterUserPage } from './routes/register-user'
import { ShareGuidePage } from './routes/share-guide'
import { VerifyEmailPage } from './routes/verify-email'

const routes = defineRoutes([
  // Public, standalone read-only guide share page. No Layout, no auth guard,
  // so anyone with the link can view it.
  { path: '/g/:token', component: ShareGuidePage },
  {
    component: Layout,
    children: [
      // Public routes, all nested under the PublicOnly guard.
      {
        component: PublicOnly,
        children: [
          { path: '/', component: LandingPage },
          { path: '/register', component: RegisterUserPage },
          { path: '/login', component: LoginPage },
        ],
      },

      // Protected routes, all nested under the Protected guard.
      {
        component: Protected,
        children: [
          { path: '/home', component: Home },
          { path: '/verify-email', component: VerifyEmailPage },
          { path: '/checkout', component: CheckoutPage },
          { path: '/checkout/done', component: CheckoutDonePage },
          { path: '/configs/new', component: ConfigNew },
          { path: '/configs/:id', component: ConfigDetail },
          { path: '/configs/:id/guide', component: OperationGuidePage },
          { path: '/collections', component: CollectionsPage },
          { path: '/collections/:id', component: CollectionDetailPage },
          { path: '/profile', component: ProfilePage },
        ],
      },

      // Not found.
      { path: '*', component: NotFound },
    ],
  },
])

export const Router = createRouter({ routes, preloadLinks: intentPreload() })
