import { createRouter } from '@solidjs/router'

import { Protected } from './components/auth-guards/protected'
import { PublicOnly } from './components/auth-guards/public-only'
import { Layout } from './components/layout/layout'
import { AuthProvider } from './contexts/auth-context'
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

const Router = createRouter({
  routes: [
    // Public share links intentionally have no layout or auth guard.
    { path: '/g/:token', component: ShareGuidePage },
    {
      path: '/',
      component: Layout,
      children: [
        {
          path: '/',
          component: PublicOnly,
          children: [
            { path: '/', component: LandingPage },
            { path: '/register', component: RegisterUserPage },
            { path: '/login', component: LoginPage },
          ],
        },
        {
          path: '/',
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
        { path: '*', component: NotFound },
      ],
    },
  ],
})

export function App() {
  return (
    <AuthProvider>
      <Router />
    </AuthProvider>
  )
}
