import { Route, Router } from '@solidjs/router'

import { Protected } from './components/auth-guards/protected'
import { PublicOnly } from './components/auth-guards/public-only'
import { Layout } from './components/layout/layout'
import { AuthProvider } from './contexts/auth-context'
import { LandingPage } from './routes'
import NotFound from './routes/[...404]'
import { CheckoutDonePage } from './routes/checkout-done'
import { CheckoutPage } from './routes/checkout'
import { CollectionDetailPage } from './routes/collection-detail'
import { CollectionsPage } from './routes/collections'
import { ConfigDetail } from './routes/config-detail'
import { ConfigNew } from './routes/config-new'
import { OperationGuidePage } from './routes/operation-guide'
import { Home } from './routes/home'
import { LoginPage } from './routes/login'
import { ProfilePage } from './routes/profile'
import { RegisterUserPage } from './routes/register-user'
import { ShareGuidePage } from './routes/share-guide'
import { VerifyEmailPage } from './routes/verify-email'

export function App() {
  return (
    <AuthProvider>
      <Router>
        {/* Public, standalone read-only guide share page — no Layout, no
            auth guard, so anyone with the link can view it. */}
        <Route
          path="/g/:token"
          component={ShareGuidePage}
        />

        <Route
          path={'/'}
          component={Layout}
        >
          {/* Public routes - all nested under PublicOnly guard */}
          <Route
            path="/"
            component={PublicOnly}
          >
            <Route
              path="/"
              component={LandingPage}
            />
            <Route
              path="/register"
              component={RegisterUserPage}
            />
            <Route
              path="/login"
              component={LoginPage}
            />
          </Route>

          {/* Protected routes - all nested under Protected guard */}
          <Route
            path="/"
            component={Protected}
          >
            <Route
              path="/home"
              component={Home}
            />
            <Route
              path="/verify-email"
              component={VerifyEmailPage}
            />
            <Route
              path="/checkout"
              component={CheckoutPage}
            />
            <Route
              path="/checkout/done"
              component={CheckoutDonePage}
            />
            <Route
              path="/configs/new"
              component={ConfigNew}
            />
            <Route
              path="/configs/:id"
              component={ConfigDetail}
            />
            <Route
              path="/configs/:id/guide"
              component={OperationGuidePage}
            />
            <Route
              path="/collections"
              component={CollectionsPage}
            />
            <Route
              path="/collections/:id"
              component={CollectionDetailPage}
            />
            <Route
              path="/profile"
              component={ProfilePage}
            />
          </Route>

          {/* Not Found */}
          <Route
            path="*"
            component={NotFound}
          />
        </Route>
      </Router>
    </AuthProvider>
  )
}
